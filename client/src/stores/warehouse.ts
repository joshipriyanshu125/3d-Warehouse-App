import { create } from 'zustand';
import {
  seedData,
  docksForSite,
  trucksForSite,
  forkliftsForSite,
  inventoryForSite,
  shipmentsForSite,
  isLowStock,
} from '@/data';
import type {
  Site,
  Dock,
  Truck,
  Forklift,
  InventoryItem,
  Shipment,
  TruckStatus,
  ForkliftStatus,
  DockStatus,
} from '@/data';
import type { Overview, OverviewSummary } from '@/types';

export type TruckFilter = 'all' | TruckStatus;

interface WarehouseState {
  // Current site
  currentSiteId: string;
  setSiteId: (siteId: string) => void;

  // Domain data
  sites: Site[];
  docks: Dock[];
  trucks: Truck[];
  forklifts: Forklift[];
  inventory: InventoryItem[];
  shipments: Shipment[];

  // Filters
  delayedOnly: boolean;
  truckStatusFilter: TruckFilter;
  setDelayedOnly: (delayedOnly: boolean) => void;
  setTruckStatusFilter: (status: TruckFilter) => void;

  // Selected item live update tick
  lastTick: number;

  // Actions
  tickSimulation: () => void;
  getItemLiveStatus: (
    kind: string,
    id: string
  ) => {
    name: string;
    state: string;
    currentShipment: string | null;
    lastUpdate: string;
    details?: Record<string, any>;
  } | null;

  // Computed overview selector helper
  getOverview: () => Overview;
}

const TRUCK_STATUS_FLOW: TruckStatus[] = [
  'scheduled',
  'en_route',
  'on_site',
  'loading',
  'unloading',
  'departed',
];

const FORKLIFT_STATUS_FLOW: ForkliftStatus[] = [
  'idle',
  'moving',
  'loading',
  'unloading',
  'moving',
  'charging',
];

export const useWarehouseStore = create<WarehouseState>((set, get) => ({
  currentSiteId: 'site-riverside',
  setSiteId: (currentSiteId: string) => set({ currentSiteId }),

  sites: [...seedData.sites],
  docks: [...seedData.docks],
  trucks: [...seedData.trucks],
  forklifts: [...seedData.forklifts],
  inventory: [...seedData.inventory],
  shipments: [...seedData.shipments],

  delayedOnly: false,
  truckStatusFilter: 'all',
  setDelayedOnly: (delayedOnly: boolean) => set({ delayedOnly }),
  setTruckStatusFilter: (truckStatusFilter: TruckFilter) => set({ truckStatusFilter }),

  lastTick: Date.now(),

  tickSimulation: () => {
    const nowIso = new Date().toISOString();

    set((state) => {
      // Pick one or two trucks to update status / progress
      const trucks = state.trucks.map((truck, idx) => {
        // Change one truck every tick cyclically
        if (idx % 3 === Math.floor((Date.now() / 2000) % 3)) {
          let nextProgress = truck.progress + 5;
          let nextStatus = truck.status;

          if (nextProgress >= 100) {
            nextProgress = 0;
            const currentIdx = TRUCK_STATUS_FLOW.indexOf(truck.status);
            nextStatus =
              currentIdx >= 0 && currentIdx < TRUCK_STATUS_FLOW.length - 1
                ? TRUCK_STATUS_FLOW[currentIdx + 1]
                : TRUCK_STATUS_FLOW[0];
          }

          return {
            ...truck,
            progress: nextProgress,
            status: nextStatus,
            updatedAt: nowIso,
          };
        }
        return truck;
      });

      // Update forklifts: battery discharge / recharge, speed, status
      const forklifts = state.forklifts.map((forklift, idx) => {
        if (idx % 2 === Math.floor((Date.now() / 2000) % 2)) {
          let nextBattery = forklift.battery;
          let nextStatus = forklift.status;

          if (forklift.status === 'charging') {
            nextBattery = Math.min(100, forklift.battery + 2);
            if (nextBattery >= 98) nextStatus = 'idle';
          } else {
            nextBattery = Math.max(12, forklift.battery - 1);
            if (nextBattery <= 18) {
              nextStatus = 'charging';
            } else {
              const currentIdx = FORKLIFT_STATUS_FLOW.indexOf(forklift.status);
              nextStatus =
                FORKLIFT_STATUS_FLOW[(currentIdx + 1) % FORKLIFT_STATUS_FLOW.length];
            }
          }

          return {
            ...forklift,
            battery: nextBattery,
            status: nextStatus,
            speed: nextStatus === 'idle' || nextStatus === 'charging' ? 0 : 2.2 + (idx % 3) * 0.4,
            movesToday: forklift.movesToday + (nextStatus === 'unloading' ? 1 : 0),
            updatedAt: nowIso,
          };
        }
        return forklift;
      });

      // Synchronize dock statuses with trucks parked at them
      const docks = state.docks.map((dock) => {
        const dockedTruck = trucks.find((t) => t.dockId === dock.id);
        if (!dockedTruck) {
          return dock.status === 'maintenance'
            ? dock
            : { ...dock, status: 'available' as DockStatus, truckId: null, updatedAt: nowIso };
        }
        const dockStatus: DockStatus =
          dockedTruck.status === 'loading'
            ? 'loading'
            : dockedTruck.status === 'unloading'
              ? 'unloading'
              : 'available';
        return {
          ...dock,
          status: dockStatus,
          truckId: dockedTruck.id,
          shipmentId: dockedTruck.shipmentId,
          updatedAt: nowIso,
        };
      });

      return {
        trucks,
        forklifts,
        docks,
        lastTick: Date.now(),
      };
    });
  },

  getItemLiveStatus: (kind: string, id: string) => {
    const { trucks, forklifts, docks, inventory, shipments, sites } = get();

    if (kind === 'truck') {
      const truck = trucks.find((t) => t.id === id);
      if (!truck) return null;
      const shipment = shipments.find((s) => s.id === truck.shipmentId);
      return {
        name: `${truck.code} (${truck.carrier})`,
        state: truck.status.replace('_', ' ').toUpperCase(),
        currentShipment: shipment ? `${shipment.code} · ${shipment.destination}` : 'None assigned',
        lastUpdate: truck.updatedAt,
        details: {
          Progress: `${truck.progress}%`,
          Driver: truck.driver,
          Trailer: truck.trailer,
          Plate: truck.plate,
          Direction: truck.direction,
        },
      };
    }

    if (kind === 'forklift') {
      const forklift = forklifts.find((f) => f.id === id);
      if (!forklift) return null;
      const shipment = shipments.find((s) => s.id === forklift.shipmentId);
      return {
        name: `${forklift.code} (${forklift.name})`,
        state: forklift.status.toUpperCase(),
        currentShipment: shipment ? shipment.code : 'None assigned',
        lastUpdate: forklift.updatedAt,
        details: {
          Operator: forklift.operator,
          Battery: `${Math.round(forklift.battery)}%`,
          Speed: `${forklift.speed.toFixed(1)} m/s`,
          'Moves Today': forklift.movesToday,
        },
      };
    }

    if (kind === 'dock') {
      const dock = docks.find((d) => d.id === id);
      if (!dock) return null;
      const shipment = shipments.find((s) => s.id === dock.shipmentId);
      return {
        name: `${dock.name} (${dock.code})`,
        state: dock.status.toUpperCase(),
        currentShipment: shipment ? shipment.code : 'Vacant',
        lastUpdate: dock.updatedAt,
        details: {
          'Assigned Truck': dock.truckId || 'None',
        },
      };
    }

    if (kind === 'inventory') {
      const item = inventory.find((i) => i.id === id);
      if (!item) return null;
      return {
        name: item.name,
        state: isLowStock(item) ? 'LOW STOCK ALERT' : 'OPTIMAL STOCK',
        currentShipment: null,
        lastUpdate: item.updatedAt,
        details: {
          SKU: item.sku,
          Category: item.category,
          Quantity: `${item.quantity} units`,
          Pallets: item.pallets,
          Location: item.location,
          'Reorder Point': `${item.reorderPoint} units`,
        },
      };
    }

    if (kind === 'shipment') {
      const shipment = shipments.find((s) => s.id === id);
      if (!shipment) return null;
      return {
        name: `${shipment.code} (${shipment.customer})`,
        state: shipment.status.toUpperCase(),
        currentShipment: shipment.code,
        lastUpdate: shipment.updatedAt,
        details: {
          Carrier: shipment.carrier,
          Origin: shipment.origin,
          Destination: shipment.destination,
          Priority: shipment.priority,
          ETA: shipment.eta,
          Value: `$${shipment.value.toLocaleString()}`,
        },
      };
    }

    if (kind === 'warehouse') {
      const site = sites.find((s) => s.id === id);
      if (!site) return null;
      return {
        name: site.name,
        state: site.status.toUpperCase(),
        currentShipment: null,
        lastUpdate: site.updatedAt,
        details: {
          Code: site.code,
          City: `${site.city}, ${site.region}`,
          Capacity: `${site.capacityPallets} pallets`,
        },
      };
    }

    return null;
  },

  getOverview: (): Overview => {
    const {
      currentSiteId,
      sites,
      docks: allDocks,
      trucks: allTrucks,
      forklifts: allForklifts,
      inventory: allInventory,
      shipments: allShipments,
      delayedOnly,
      truckStatusFilter,
    } = get();

    const site = sites.find((s) => s.id === currentSiteId) ?? sites[0];

    const rawDocks = docksForSite({ sites, docks: allDocks, trucks: allTrucks, forklifts: allForklifts, inventory: allInventory, shipments: allShipments }, site.id);
    const rawTrucks = trucksForSite({ sites, docks: allDocks, trucks: allTrucks, forklifts: allForklifts, inventory: allInventory, shipments: allShipments }, site.id);
    const rawForklifts = forkliftsForSite({ sites, docks: allDocks, trucks: allTrucks, forklifts: allForklifts, inventory: allInventory, shipments: allShipments }, site.id);
    const rawInventory = inventoryForSite({ sites, docks: allDocks, trucks: allTrucks, forklifts: allForklifts, inventory: allInventory, shipments: allShipments }, site.id);
    const rawShipments = shipmentsForSite({ sites, docks: allDocks, trucks: allTrucks, forklifts: allForklifts, inventory: allInventory, shipments: allShipments }, site.id);

    // Apply filters
    const filteredTrucks = rawTrucks.filter((t) => {
      if (truckStatusFilter !== 'all' && t.status !== truckStatusFilter) return false;
      return true;
    });

    const filteredShipments = rawShipments.filter((s) => {
      if (delayedOnly && s.status !== 'delayed') return false;
      return true;
    });

    // Populate Docks
    const docks = rawDocks.map((dock) => {
      const truck = rawTrucks.find((t) => t.id === dock.truckId);
      const shipment = rawShipments.find((s) => s.id === dock.shipmentId);
      return {
        id: dock.id,
        code: dock.code,
        label: dock.name,
        status: dock.status,
        truck: truck
          ? {
              id: truck.id,
              code: truck.code,
              carrier: truck.carrier,
              status: truck.status,
              type: truck.direction,
              progress: truck.progress,
            }
          : null,
        shipment: shipment ? { id: shipment.id, code: shipment.code } : null,
      };
    });

    // Populate Trucks
    const trucks = filteredTrucks.map((truck) => {
      const dock = rawDocks.find((d) => d.id === truck.dockId);
      const shipment = rawShipments.find((s) => s.id === truck.shipmentId);
      return {
        id: truck.id,
        code: truck.code,
        carrier: truck.carrier,
        carrierColor: site.accent,
        type: truck.direction,
        status: truck.status,
        progress: truck.progress,
        etaMinutes: truck.eta
          ? Math.max(0, Math.round((new Date(truck.eta).getTime() - Date.now()) / 60000))
          : 0,
        driver: truck.driver,
        origin: shipment?.origin || 'Distribution Point',
        destination: shipment?.destination || site.name,
        plate: truck.plate,
        trailer: truck.trailer,
        notes: `Assigned to bay ${dock?.code || 'None'}`,
        dock: dock ? { id: dock.id, code: dock.code, label: dock.name } : null,
        shipment: shipment ? { id: shipment.id, code: shipment.code } : null,
      };
    });

    // Populate Forklifts
    const forklifts = rawForklifts.map((forklift) => {
      const dock = rawDocks.find((d) => d.id === forklift.dockId);
      const truck = rawTrucks.find((t) => t.id === forklift.assignedTruckId);
      return {
        id: forklift.id,
        code: forklift.code,
        name: forklift.name,
        operator: forklift.operator,
        status: forklift.status,
        battery: forklift.battery,
        speed: forklift.speed,
        movesToday: forklift.movesToday,
        position: { x: forklift.position[0], z: forklift.position[2] },
        dock: dock ? { id: dock.id, code: dock.code, label: dock.name } : null,
        assignedTruck: truck
          ? {
              id: truck.id,
              code: truck.code,
              carrier: truck.carrier,
              status: truck.status,
            }
          : null,
      };
    });

    // Populate Inventory
    const inventory = rawInventory.map((item) => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      pallets: item.pallets,
      unitsPerPallet: item.unitsPerPallet,
      location: item.location,
      reorderPoint: item.reorderPoint,
      lowStock: isLowStock(item),
      fillPercent: Math.min(100, Math.round((item.quantity / (item.reorderPoint * 2)) * 100)),
      lastCountedAt: item.lastCountedAt,
    }));

    // Populate Shipments
    const shipments = filteredShipments.map((shipment) => {
      const truck = rawTrucks.find((t) => t.id === shipment.truckId);
      return {
        id: shipment.id,
        code: shipment.code,
        customer: shipment.customer,
        origin: shipment.origin,
        destination: shipment.destination,
        carrier: shipment.carrier,
        status: (shipment.status === 'unloading'
          ? 'loading'
          : shipment.status === 'scheduled'
            ? 'confirmed'
            : shipment.status) as any,
        progress: shipment.progress,
        priority: shipment.priority === 'low' ? 'standard' : shipment.priority,
        value: shipment.value,
        eta: shipment.eta,
        deliveredAt: shipment.deliveredAt,
        onTime: shipment.onTime,
        stages: [
          { key: 'confirmed', label: 'Order Confirmed', status: 'done', at: shipment.createdAt },
          {
            key: 'loading',
            label: 'Loading Bay',
            status: shipment.progress >= 30 ? 'done' : 'active',
          },
          {
            key: 'in_transit',
            label: 'In Transit',
            status: shipment.progress >= 70 ? 'done' : shipment.progress >= 30 ? 'active' : 'upcoming',
          },
          {
            key: 'delivered',
            label: 'Delivered',
            status: shipment.status === 'delivered' ? 'done' : 'upcoming',
          },
        ] as any[],
        lines: shipment.lines.map((l) => ({
          sku: l.inventoryItemId,
          name: 'Manifest SKU Item',
          qty: l.quantity,
        })),
        truck: truck ? { id: truck.id, code: truck.code, carrier: truck.carrier } : null,
      };
    });

    // KPI summary calculations
    const docksInUse = rawDocks.filter((d) => d.status === 'loading' || d.status === 'unloading').length;
    const docksAvailable = rawDocks.filter((d) => d.status === 'available').length;
    const activeTrucks = rawTrucks.filter((t) =>
      ['loading', 'unloading', 'on_site', 'en_route'].includes(t.status)
    ).length;
    const lowStockCount = rawInventory.filter((i) => isLowStock(i)).length;

    const deliveredShipments = rawShipments.filter((s) => s.status === 'delivered');
    const onTimeCount = deliveredShipments.filter((s) => s.onTime !== false).length;
    const onTimeDeliveryRate =
      deliveredShipments.length > 0
        ? Math.round((onTimeCount / deliveredShipments.length) * 100)
        : 96.2;

    const totalStockPallets = rawInventory.reduce((acc, i) => acc + i.pallets, 0);

    const summary: OverviewSummary = {
      stockPallets: totalStockPallets,
      stockUnits: rawInventory.reduce((acc, i) => acc + i.quantity, 0),
      trucksOnSite: rawTrucks.filter((t) => ['loading', 'unloading', 'on_site'].includes(t.status)).length,
      inboundTrucks: rawTrucks.filter((t) => t.direction === 'inbound').length,
      onTimeDelivery: onTimeDeliveryRate,
      otdDelta: 1.4,
      capacityPercent: Math.round((totalStockPallets / site.capacityPallets) * 100),
      capacityPallets: site.capacityPallets,
      docksAvailable,
      docksTotal: rawDocks.length,
      forkliftsActive: rawForklifts.filter((f) => f.status !== 'idle' && f.status !== 'charging').length,
      forkliftsTotal: rawForklifts.length,
      activeShipments: rawShipments.filter((s) => s.status !== 'delivered').length,
      lowStockCount,
      totalTrucks: rawTrucks.length,
    };

    return {
      site: {
        id: site.id,
        code: site.code,
        name: site.name,
        city: site.city,
        region: site.region,
        address: site.address,
        accent: site.accent,
        capacityPallets: site.capacityPallets,
        usedPallets: totalStockPallets,
        capacityPercent: Math.round((totalStockPallets / site.capacityPallets) * 100),
        dockCount: rawDocks.length,
        forkliftCount: rawForklifts.length,
        status: site.status,
        timezone: site.timezone,
        scene: { variant: 'hub', rotation: site.rotationY },
        stats: {
          otd30d: onTimeDeliveryRate,
          otdDelta: 1.4,
          onTimeDeliveries: 48,
          totalDeliveries: 50,
          stockTrend: [1200, 1340, 1420, 1500, 1610, totalStockPallets],
          truckTrend: [6, 8, 9, 7, 10, activeTrucks],
          otdTrend: [92, 94, 93, 95, 96, onTimeDeliveryRate],
          capacityTrend: [65, 70, 72, 75, 78, Math.round((totalStockPallets / site.capacityPallets) * 100)],
        },
      },
      summary,
      trends: {
        stock: [1200, 1340, 1420, 1500, 1610, totalStockPallets],
        trucks: [6, 8, 9, 7, 10, activeTrucks],
        otd: [92, 94, 93, 95, 96, onTimeDeliveryRate],
        capacity: [65, 70, 72, 75, 78, Math.round((totalStockPallets / site.capacityPallets) * 100)],
      },
      docks,
      forklifts,
      trucks,
      shipments,
      inventory,
      categories: [
        { name: 'Electronics', pallets: 620, percent: 35, color: '#f59e0b' },
        { name: 'Apparel', pallets: 380, percent: 22, color: '#d97706' },
        { name: 'Industrial', pallets: 320, percent: 18, color: '#b45309' },
        { name: 'Food & Beverage', pallets: 280, percent: 15, color: '#78350f' },
        { name: 'PPE', pallets: 180, percent: 10, color: '#fbbf24' },
      ],
      activity: [
        {
          id: 'act-1',
          type: 'truck',
          title: 'Truck Dispatched',
          message: 'TRK-2051 departed to bay B1',
          entityType: 'truck',
          entityId: 'truck-wh01-01',
          createdAt: new Date().toISOString(),
        },
      ],
      meta: { generatedAt: new Date().toISOString() },
    };
  },
}));
