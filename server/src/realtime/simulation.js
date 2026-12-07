import { env } from '../config/env.js';
import { createId, findById, serializeRecord, store } from '../store/memory.js';
import { emitNotification, emitSiteUpdate } from './socket.js';

const POLL_MS = 25_000;
const MINUTE = 60_000;
const MAX_ACTIVITIES = 250;
const MAX_NOTIFICATIONS = 150;

function logActivity(siteId, type, title, message, entityType, entityId) {
  const now = new Date();
  const entry = {
    id: createId(),
    siteId,
    type,
    title,
    message,
    entityType: entityType || null,
    entityId: entityId ? String(entityId) : null,
    createdAt: now,
    updatedAt: now,
  };
  store.activities.push(entry);
  if (store.activities.length > MAX_ACTIVITIES) {
    store.activities.splice(0, store.activities.length - MAX_ACTIVITIES);
  }
  return entry;
}

function notify(io, siteId, type, title, message, link = null) {
  const unreadCount = store.notifications.filter((n) => n.siteId === siteId && !n.read).length;
  if (unreadCount >= 5) return null;
  const now = new Date();
  const notification = {
    id: createId(),
    siteId,
    userId: null,
    type,
    title,
    message,
    read: false,
    link,
    createdAt: now,
    updatedAt: now,
  };
  store.notifications.push(notification);
  if (store.notifications.length > MAX_NOTIFICATIONS) {
    store.notifications.splice(0, store.notifications.length - MAX_NOTIFICATIONS);
  }
  emitNotification(io, siteId, serializeRecord(notification));
  return notification;
}

function applyStatusToStages(shipment, status, now) {
  const order = ['confirmed', 'picked', 'loading', 'in_transit', 'delivered'];
  const index = status === 'delayed' ? 3 : order.indexOf(status);
  if (index < 0) return;

  shipment.stages = shipment.stages.map((stage, i) => {
    if (status === 'delivered') {
      return {
        ...stage,
        status: 'done',
        at: stage.at || new Date(now.getTime() - (4 - i) * 30 * MINUTE),
        eta: null,
      };
    }
    if (i < index) {
      return {
        ...stage,
        status: 'done',
        at: stage.at || new Date(now.getTime() - (index - i) * 30 * MINUTE),
        eta: null,
      };
    }
    if (i === index) {
      return {
        ...stage,
        status: status === 'delayed' ? 'late' : 'active',
        at: stage.at || now,
        eta: stage.eta || new Date(now.getTime() + 30 * MINUTE),
      };
    }
    return {
      ...stage,
      status: 'upcoming',
      at: null,
      eta: stage.eta || new Date(now.getTime() + (i - index) * 35 * MINUTE),
    };
  });
}

async function runTick(io, tickCount) {
  const changedSites = new Set();

  for (const site of store.sites) {
    const siteId = site.id;
    const trucks = store.trucks.filter((truck) => truck.siteId === siteId);
    const truckById = new Map(trucks.map((truck) => [truck.id, truck]));
    const shipments = store.shipments.filter(
      (shipment) => shipment.siteId === siteId && ['loading', 'in_transit'].includes(shipment.status)
    );

    for (const truck of trucks) {
      let changed = false;

      if (truck.status === 'scheduled') {
        if (tickCount % 3 === 0) {
          truck.etaMinutes = Math.max(0, truck.etaMinutes - 2);
          if (truck.etaMinutes <= 18) {
            truck.status = 'en_route';
            truck.progress = 20;
          }
          changed = true;
        }
      } else if (truck.status === 'en_route' || truck.status === 'delayed') {
        truck.progress = Math.min(99, truck.progress + 4);
        if (tickCount % 2 === 0) truck.etaMinutes = Math.max(0, truck.etaMinutes - 1);
        if (truck.etaMinutes <= 0) {
          const dock = store.docks.find((item) => item.siteId === siteId && item.status === 'available');
          if (dock) {
            truck.status = 'docking';
            truck.progress = 15;
            truck.dockId = dock.id;
            dock.status = 'reserved';
            dock.truckId = truck.id;
            dock.shipmentId = truck.shipmentId || null;
            dock.updatedAt = new Date();
            logActivity(
              siteId,
              'truck',
              `${truck.code} docking at ${dock.label}`,
              `${truck.carrier} is reversing into ${dock.label}.`,
              'truck',
              truck.id
            );
          }
        }
        changed = true;
      } else if (truck.status === 'docking') {
        truck.progress = Math.min(100, truck.progress + 35);
        if (truck.progress >= 80) {
          truck.status = truck.type === 'outbound' ? 'loading' : 'unloading';
          truck.progress = 12;
          truck.etaMinutes = 16;
          if (truck.dockId) {
            const dock = findById(store.docks, truck.dockId);
            if (dock) {
              dock.status = truck.status;
              dock.truckId = truck.id;
              dock.shipmentId = truck.shipmentId || null;
              dock.updatedAt = new Date();
            }
            notify(
              io,
              siteId,
              'info',
              `${truck.code} docked at ${dock?.label || 'bay'}`,
              `${truck.carrier} started ${truck.status}.`,
              '/'
            );
          }
        }
        changed = true;
      } else if (truck.status === 'loading' || truck.status === 'unloading') {
        truck.progress = Math.min(100, truck.progress + 4);
        if (tickCount % 2 === 0 && truck.etaMinutes > 1) truck.etaMinutes -= 1;
        if (truck.progress >= 100) {
          const oldDockId = truck.dockId;
          truck.status = 'departed';
          truck.etaMinutes = 0;
          truck.progress = 10;
          truck.dockId = null;
          if (oldDockId) {
            const oldDock = findById(store.docks, oldDockId);
            if (oldDock) {
              oldDock.status = 'available';
              oldDock.truckId = null;
              oldDock.shipmentId = null;
              oldDock.updatedAt = new Date();
            }
          }
          for (const forklift of store.forklifts) {
            if (forklift.siteId === siteId && forklift.assignedTruckId === truck.id) {
              forklift.status = 'moving';
              forklift.assignedTruckId = null;
              forklift.dockId = null;
              forklift.speed = 1.1;
              forklift.updatedAt = new Date();
            }
          }
          if (truck.shipmentId) {
            const shipment = findById(store.shipments, truck.shipmentId);
            if (shipment && shipment.status !== 'delivered') {
              shipment.status = 'in_transit';
              shipment.progress = Math.max(shipment.progress, 60);
              applyStatusToStages(shipment, 'in_transit', new Date());
              shipment.updatedAt = new Date();
            }
          }
          logActivity(
            siteId,
            'truck',
            `${truck.code} departed`,
            `${truck.carrier} left the yard toward ${truck.destination}.`,
            'truck',
            truck.id
          );
          notify(
            io,
            siteId,
            'success',
            `${truck.code} departed`,
            `The trailer is on the road to ${truck.destination}.`,
            '/shipments'
          );
        }
        changed = true;
      } else if (truck.status === 'departed') {
        truck.progress = Math.min(100, truck.progress + 18);
        if (truck.progress >= 100) {
          truck.status = 'en_route';
          truck.progress = 15;
          truck.etaMinutes = 3;
        }
        changed = true;
      }

      if (changed) {
        truck.updatedAt = new Date();
        changedSites.add(siteId);
      }
    }

    for (const shipment of shipments) {
      let changed = false;
      const truck = shipment.truckId ? truckById.get(shipment.truckId) : null;

      if (shipment.status === 'loading') {
        const nextProgress = Math.max(shipment.progress, truck?.progress || 0);
        if (nextProgress !== shipment.progress) {
          shipment.progress = nextProgress;
          changed = true;
        }
      } else if (shipment.status === 'in_transit') {
        shipment.progress = Math.min(100, shipment.progress + 2);
        changed = true;
        if (shipment.progress >= 100) {
          shipment.status = 'delivered';
          shipment.deliveredAt = new Date();
          shipment.onTime = true;
          applyStatusToStages(shipment, 'delivered', new Date());
          logActivity(
            siteId,
            'shipment',
            `${shipment.code} delivered`,
            `${shipment.customer} received the shipment on time.`,
            'shipment',
            shipment.id
          );
          notify(
            io,
            siteId,
            'success',
            `${shipment.code} delivered`,
            `${shipment.customer} signed for the delivery.`,
            '/shipments'
          );
        }
      }

      if (changed) {
        shipment.updatedAt = new Date();
        changedSites.add(siteId);
      }
    }

    const forklifts = store.forklifts.filter(
      (forklift) =>
        forklift.siteId === siteId &&
        ['loading', 'unloading', 'moving', 'charging', 'idle'].includes(forklift.status)
    );
    const busyDock = store.docks.find(
      (dock) => dock.siteId === siteId && ['loading', 'unloading'].includes(dock.status)
    );

    for (const forklift of forklifts) {
      if (forklift.status === 'charging') {
        forklift.battery = Math.min(100, forklift.battery + 3);
        forklift.speed = 0;
        if (forklift.battery >= 94) {
          forklift.status = busyDock ? busyDock.status : 'moving';
          forklift.dockId = busyDock?.id || null;
          forklift.assignedTruckId = busyDock?.truckId || null;
          forklift.speed = 1.1;
        }
      } else if (forklift.status === 'idle') {
        if (tickCount % 3 === 0 && busyDock) {
          forklift.status = busyDock.status;
          forklift.dockId = busyDock.id;
          forklift.assignedTruckId = busyDock.truckId || null;
          forklift.speed = 0.9;
        }
      } else {
        forklift.battery = Math.max(12, forklift.battery - 0.6);
        forklift.speed = Math.round((0.6 + ((tickCount + forklift.movesToday) % 8) * 0.14) * 10) / 10;
        if (tickCount % 2 === 0) forklift.movesToday += 1;
        if (forklift.battery <= 18) {
          forklift.status = 'charging';
          forklift.speed = 0;
          forklift.dockId = null;
          forklift.assignedTruckId = null;
        }
      }
      forklift.updatedAt = new Date();
      changedSites.add(siteId);
    }
  }

  for (const siteId of changedSites) {
    emitSiteUpdate(io, siteId);
  }
}

export function startSimulation(io) {
  if (!env.simulation) {
    console.log('[sim] Live simulation disabled (SIMULATION=false).');
    return () => {};
  }

  console.log('[sim] Live warehouse simulation is running.');
  let tickCount = 0;
  let running = false;

  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    tickCount += 1;
    try {
      await runTick(io, tickCount);
    } catch (error) {
      console.error('[sim] tick failed:', error.message);
    } finally {
      running = false;
    }
  }, POLL_MS);

  timer.unref?.();
  return () => clearInterval(timer);
}
