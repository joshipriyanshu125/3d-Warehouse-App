
import { env } from '../config/env.js';
import { Site } from '../models/Site.js';
import { Dock } from '../models/Dock.js';
import { Truck } from '../models/Truck.js';
import { Forklift } from '../models/Forklift.js';
import { Shipment } from '../models/Shipment.js';
import { Activity } from '../models/Activity.js';
import { Notification } from '../models/Notification.js';
import { emitNotification, emitSiteUpdate } from './socket.js';

const POLL_MS = 30_000;
const MINUTE = 60_000;

async function logActivity(siteId, type, title, message, entityType, entityId) {
  const activity = await Activity.create({
    siteId,
    type,
    title,
    message,
    entityType: entityType || null,
    entityId: entityId ? String(entityId) : null,
  });
  return activity;
}

async function notify(io, siteId, type, title, message, link = null) {
  const notification = await Notification.create({
    siteId,
    type,
    title,
    message,
    link,
  });
  emitNotification(io, siteId, notification.toJSON());
  return notification;
}

function applyStatusToStages(shipment, status, now) {
  const order = ['confirmed', 'picked', 'loading', 'in_transit', 'delivered'];
  const index = status === 'delayed' ? 3 : order.indexOf(status);
  if (index < 0) return;

  shipment.stages = shipment.stages.map((stage, i) => {
    const plain = stage.toObject ? stage.toObject() : stage;
    if (status === 'delivered') {
      return {
        ...plain,
        status: 'done',
        at: plain.at || new Date(now.getTime() - (4 - i) * 30 * MINUTE),
        eta: null,
      };
    }
    if (i < index) {
      return {
        ...plain,
        status: 'done',
        at: plain.at || new Date(now.getTime() - (index - i) * 30 * MINUTE),
        eta: null,
      };
    }
    if (i === index) {
      return {
        ...plain,
        status: status === 'delayed' ? 'late' : 'active',
        at: plain.at || now,
        eta: plain.eta || new Date(now.getTime() + 30 * MINUTE),
      };
    }
    return {
      ...plain,
      status: 'upcoming',
      at: null,
      eta: plain.eta || new Date(now.getTime() + (i - index) * 35 * MINUTE),
    };
  });
}

async function runTick(io, tickCount) {
  const sites = await Site.find().select('_id code');
  const changedSites = new Set();

  for (const site of sites) {
    const siteId = site._id;
    const trucks = await Truck.find({
      siteId,
      status: { $in: ['en_route', 'on_site', 'loading', 'unloading', 'delayed'] },
    });
    const truckById = new Map(trucks.map((truck) => [truck.id, truck]));
    const shipments = await Shipment.find({
      siteId,
      status: { $in: ['loading', 'in_transit'] },
    });

    for (const truck of trucks) {
      let changed = false;

      if (truck.status === 'en_route' || truck.status === 'delayed') {
        truck.progress = Math.min(99, truck.progress + 2);
        if (tickCount % 2 === 0) truck.etaMinutes = Math.max(0, truck.etaMinutes - 1);
        if (truck.etaMinutes <= 0) {
          const dock = await Dock.findOne({ siteId, status: 'available' });
          if (dock) {
            truck.status = truck.type === 'outbound' ? 'loading' : 'unloading';
            truck.dockId = dock._id;
            dock.status = truck.status;
            dock.truckId = truck._id;
            dock.shipmentId = truck.shipmentId || null;
            await dock.save();
            await logActivity(
              siteId,
              'truck',
              `${truck.code} docked at ${dock.label}`,
              `${truck.carrier} is now ${truck.status} at ${dock.label}.`,
              'truck',
              truck._id
            );
            await notify(
              io,
              siteId,
              'info',
              `${truck.code} arrived`,
              `${truck.carrier} is at ${dock.label}.`,
              '/'
            );
            changed = true;
          }
        }
        changed = true;
      } else if (truck.status === 'loading' || truck.status === 'unloading') {
        truck.progress = Math.min(100, truck.progress + 3);
        if (truck.progress >= 100) {
          truck.status = 'departed';
          truck.etaMinutes = 0;
          if (truck.dockId) {
            await Dock.updateOne(
              { _id: truck.dockId },
              { $set: { status: 'available', truckId: null, shipmentId: null } }
            );
          }
          if (truck.shipmentId) {
            const shipment = await Shipment.findById(truck.shipmentId);
            if (shipment && shipment.status !== 'delivered') {
              shipment.status = 'in_transit';
              shipment.progress = Math.max(shipment.progress, 55);
              applyStatusToStages(shipment, 'in_transit', new Date());
              await shipment.save();
            }
          }
          await logActivity(
            siteId,
            'truck',
            `${truck.code} departed`,
            `${truck.carrier} left the yard toward ${truck.destination}.`,
            'truck',
            truck._id
          );
          await notify(
            io,
            siteId,
            'success',
            `${truck.code} departed`,
            `The trailer is on the road to ${truck.destination}.`,
            '/shipments'
          );
          changed = true;
        }
        changed = true;
      }

      if (changed) {
        await truck.save();
        changedSites.add(String(siteId));
      }
    }

    for (const shipment of shipments) {
      let changed = false;
      const truck = shipment.truckId ? truckById.get(String(shipment.truckId)) : null;

      if (shipment.status === 'loading') {
        const nextProgress = Math.max(shipment.progress, truck?.progress || 0);
        if (nextProgress !== shipment.progress) {
          shipment.progress = nextProgress;
          changed = true;
        }
      } else if (shipment.status === 'in_transit') {
        shipment.progress = Math.min(100, shipment.progress + 1);
        changed = true;
        if (shipment.progress >= 100) {
          shipment.status = 'delivered';
          shipment.deliveredAt = new Date();
          shipment.onTime = true;
          applyStatusToStages(shipment, 'delivered', new Date());
          await logActivity(
            siteId,
            'shipment',
            `${shipment.code} delivered`,
            `${shipment.customer} received the shipment on time.`,
            'shipment',
            shipment._id
          );
          await notify(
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
        await shipment.save();
        changedSites.add(String(siteId));
      }
    }

    const forklifts = await Forklift.find({
      siteId,
      status: { $in: ['loading', 'unloading', 'moving', 'charging'] },
    });
    for (const forklift of forklifts) {
      if (forklift.status === 'charging') {
        forklift.battery = Math.min(100, forklift.battery + 2);
        if (forklift.battery >= 92) {
          forklift.status = 'idle';
          forklift.speed = 0;
        }
      } else {
        forklift.battery = Math.max(5, forklift.battery - 0.4);
        forklift.speed = Math.round((0.4 + ((tickCount + forklift.movesToday) % 9) * 0.15) * 10) / 10;
        if (tickCount % 3 === 0) forklift.movesToday += 1;
        if (forklift.battery < 15) {
          forklift.status = 'charging';
          forklift.speed = 0;
        }
      }
      await forklift.save();
      changedSites.add(String(siteId));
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
