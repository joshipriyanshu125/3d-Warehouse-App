import { Router } from 'express';
import {
  findById,
  indexById,
  serializeInventory,
  serializeRecord,
  serializeSite,
  store,
} from '../store/memory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const CATEGORY_COLORS = {
  Electronics: '#2563EB',
  Apparel: '#7C3AED',
  'Home Goods': '#0F766E',
  Industrial: '#F59E0B',
  'Food & Bev': '#E11D48',
};

const ACTIVE_TRUCK_STATUSES = ['on_site', 'docking', 'loading', 'unloading'];
const INBOUND_STATUSES = ['en_route', 'delayed', 'scheduled'];

function withCapacity(site, stockPallets) {
  const data = serializeSite(site);
  const used = stockPallets ?? data.usedPallets;
  return {
    ...data,
    usedPallets: used,
    capacityPercent: data.capacityPallets
      ? Math.round((used / data.capacityPallets) * 1000) / 10
      : 0,
  };
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const sites = [...store.sites].sort((a, b) => a.code.localeCompare(b.code));

    const enriched = sites.map((site) => {
      const siteInventory = store.inventory.filter((item) => item.siteId === site.id);
      const siteTrucks = store.trucks.filter((item) => item.siteId === site.id);
      const siteShipments = store.shipments.filter((item) => item.siteId === site.id);
      const siteDocks = store.docks.filter((item) => item.siteId === site.id);

      const pallets = siteInventory.reduce((sum, item) => sum + item.pallets, 0);
      const stockUnits = siteInventory.reduce((sum, item) => sum + item.quantity, 0);
      const lowStockCount = siteInventory.filter((item) => item.quantity <= item.reorderPoint).length;
      const trucksOnSite = siteTrucks.filter((truck) => ACTIVE_TRUCK_STATUSES.includes(truck.status)).length;
      const inboundTrucks = siteTrucks.filter(
        (truck) => truck.type === 'inbound' && INBOUND_STATUSES.includes(truck.status)
      ).length;
      const activeShipments = siteShipments.filter((shipment) => shipment.status !== 'delivered').length;
      const docksOccupied = siteDocks.filter((dock) =>
        ['loading', 'unloading', 'reserved'].includes(dock.status)
      ).length;

      return {
        ...withCapacity(site, siteInventory.length ? pallets : site.usedPallets),
        stockUnits,
        trucksOnSite,
        inboundTrucks,
        activeShipments,
        lowStockCount,
        dockCount: siteDocks.length,
        docksOccupied,
      };
    });

    res.json({ sites: enriched });
  })
);

router.get(
  '/:id/overview',
  asyncHandler(async (req, res) => {
    const site = findById(store.sites, req.params.id);
    if (!site) return res.status(404).json({ message: 'Warehouse site not found.' });

    const docks = store.docks
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => a.code.localeCompare(b.code));
    const forklifts = store.forklifts
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => a.code.localeCompare(b.code));
    const trucks = store.trucks
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const shipments = store.shipments
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const inventory = store.inventory
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    const activity = store.activities
      .filter((item) => item.siteId === site.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    const truckById = indexById(trucks);
    const dockById = indexById(docks);
    const shipmentById = indexById(shipments);

    const stockPallets = inventory.reduce((sum, item) => sum + item.pallets, 0);
    const stockUnits = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const lowStockCount = inventory.filter((item) => item.quantity <= item.reorderPoint).length;
    const trucksOnSite = trucks.filter((truck) => ACTIVE_TRUCK_STATUSES.includes(truck.status)).length;
    const inboundTrucks = trucks.filter(
      (truck) => truck.type === 'inbound' && INBOUND_STATUSES.includes(truck.status)
    ).length;
    const docksAvailable = docks.filter((dock) => dock.status === 'available').length;
    const docksInUse = docks.filter((dock) => ['loading', 'unloading', 'reserved'].includes(dock.status)).length;
    const forkliftsActive = forklifts.filter((forklift) =>
      ['loading', 'unloading', 'moving'].includes(forklift.status)
    ).length;
    const activeShipments = shipments.filter((shipment) => shipment.status !== 'delivered').length;
    const outboundToday = trucks.filter((truck) => truck.type === 'outbound').length * 5 + 8;
    const putawaysToday = forklifts.reduce((sum, item) => sum + Math.round(item.movesToday * 0.4), 0);

    const categoryMap = new Map();
    for (const item of inventory) {
      const current = categoryMap.get(item.category) || {
        name: item.category,
        pallets: 0,
        color: CATEGORY_COLORS[item.category] || '#64748B',
      };
      current.pallets += item.pallets;
      categoryMap.set(item.category, current);
    }
    const categories = [...categoryMap.values()]
      .map((category) => ({
        ...category,
        percent: stockPallets ? Math.round((category.pallets / stockPallets) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.pallets - a.pallets);

    const statusOrder = { loading: 0, in_transit: 1, delayed: 2, picked: 3, confirmed: 4, delivered: 5 };
    const sortedShipments = [...shipments].sort(
      (a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9)
    );

    const siteData = withCapacity(site, stockPallets);
    siteData.stockUnits = stockUnits;
    siteData.lowStockCount = lowStockCount;

    res.json({
      site: siteData,
      summary: {
        stockPallets,
        stockUnits,
        trucksOnSite,
        inboundTrucks,
        onTimeDelivery: site.stats?.otd30d ?? 0,
        otdDelta: site.stats?.otdDelta ?? 0,
        capacityPercent: siteData.capacityPercent,
        capacityPallets: site.capacityPallets,
        docksAvailable,
        docksInUse,
        docksTotal: docks.length,
        forkliftsActive,
        forkliftsTotal: forklifts.length,
        activeShipments,
        lowStockCount,
        totalTrucks: trucks.length,
        outboundToday,
        putawaysToday,
      },
      trends: {
        stock: site.stats?.stockTrend || [],
        trucks: site.stats?.truckTrend || [],
        otd: site.stats?.otdTrend || [],
        capacity: site.stats?.capacityTrend || [],
      },
      docks: docks.map((dock) => {
        const truck = dock.truckId ? truckById.get(dock.truckId) : null;
        const shipment = dock.shipmentId ? shipmentById.get(dock.shipmentId) : null;
        return {
          id: dock.id,
          code: dock.code,
          label: dock.label,
          status: dock.status,
          truck: truck
            ? {
                id: truck.id,
                code: truck.code,
                carrier: truck.carrier,
                status: truck.status,
                type: truck.type,
                progress: truck.progress,
              }
            : null,
          shipment: shipment ? { id: shipment.id, code: shipment.code } : null,
        };
      }),
      forklifts: forklifts.map((forklift) => {
        const dock = forklift.dockId ? dockById.get(forklift.dockId) : null;
        const assignedTruck = forklift.assignedTruckId ? truckById.get(forklift.assignedTruckId) : null;
        return {
          id: forklift.id,
          code: forklift.code,
          name: forklift.name,
          operator: forklift.operator,
          status: forklift.status,
          battery: Math.round(forklift.battery),
          speed: forklift.speed,
          movesToday: forklift.movesToday,
          position: forklift.position,
          dock: dock ? { id: dock.id, code: dock.code, label: dock.label } : null,
          assignedTruck: assignedTruck
            ? {
                id: assignedTruck.id,
                code: assignedTruck.code,
                carrier: assignedTruck.carrier,
                status: assignedTruck.status,
              }
            : null,
        };
      }),
      trucks: trucks.map((truck) => {
        const dock = truck.dockId ? dockById.get(truck.dockId) : null;
        const shipment = truck.shipmentId ? shipmentById.get(truck.shipmentId) : null;
        return {
          id: truck.id,
          code: truck.code,
          carrier: truck.carrier,
          carrierColor: truck.carrierColor,
          type: truck.type,
          status: truck.status,
          progress: truck.progress,
          etaMinutes: truck.etaMinutes,
          driver: truck.driver,
          origin: truck.origin,
          destination: truck.destination,
          plate: truck.plate,
          trailer: truck.trailer,
          notes: truck.notes,
          dock: dock ? { id: dock.id, code: dock.code, label: dock.label } : null,
          shipment: shipment ? { id: shipment.id, code: shipment.code } : null,
        };
      }),
      shipments: sortedShipments.map((shipment) => {
        const truck = shipment.truckId ? truckById.get(shipment.truckId) : null;
        return {
          id: shipment.id,
          code: shipment.code,
          customer: shipment.customer,
          origin: shipment.origin,
          destination: shipment.destination,
          carrier: shipment.carrier,
          status: shipment.status,
          progress: shipment.progress,
          priority: shipment.priority,
          value: shipment.value,
          eta: shipment.eta,
          deliveredAt: shipment.deliveredAt,
          onTime: shipment.onTime,
          stages: shipment.stages,
          lines: shipment.lines,
          truck: truck ? { id: truck.id, code: truck.code, carrier: truck.carrier } : null,
        };
      }),
      inventory: inventory.map(serializeInventory),
      categories,
      activity: activity.map(serializeRecord),
      meta: {
        generatedAt: new Date().toISOString(),
      },
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const site = findById(store.sites, req.params.id);
    if (!site) return res.status(404).json({ message: 'Warehouse site not found.' });
    res.json({ site: serializeSite(site) });
  })
);

export default router;
