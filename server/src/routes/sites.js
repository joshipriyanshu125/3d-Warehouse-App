import { Router } from 'express';
import { Site } from '../models/Site.js';
import { Dock } from '../models/Dock.js';
import { Truck } from '../models/Truck.js';
import { Forklift } from '../models/Forklift.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { Shipment } from '../models/Shipment.js';
import { Activity } from '../models/Activity.js';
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
  const data = site.toJSON();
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
    const sites = await Site.find().sort({ code: 1 });

    const enriched = await Promise.all(
      sites.map(async (site) => {
        const [stockAgg, trucksOnSite, inboundTrucks, activeShipments, lowStock, dockCount, docksOccupied] =
          await Promise.all([
            InventoryItem.aggregate([
              { $match: { siteId: site._id } },
              { $group: { _id: null, pallets: { $sum: '$pallets' }, units: { $sum: '$quantity' } } },
            ]),
            Truck.countDocuments({ siteId: site._id, status: { $in: ACTIVE_TRUCK_STATUSES } }),
            Truck.countDocuments({ siteId: site._id, type: 'inbound', status: { $in: INBOUND_STATUSES } }),
            Shipment.countDocuments({ siteId: site._id, status: { $ne: 'delivered' } }),
            InventoryItem.countDocuments({
              siteId: site._id,
              $expr: { $lte: ['$quantity', '$reorderPoint'] },
            }),
            Dock.countDocuments({ siteId: site._id }),
            Dock.countDocuments({
              siteId: site._id,
              status: { $in: ['loading', 'unloading', 'reserved'] },
            }),
          ]);

        return {
          ...withCapacity(site, stockAgg[0]?.pallets ?? site.usedPallets),
          stockUnits: stockAgg[0]?.units ?? 0,
          trucksOnSite,
          inboundTrucks,
          activeShipments,
          lowStockCount: lowStock,
          dockCount,
          docksOccupied,
        };
      })
    );

    res.json({ sites: enriched });
  })
);

router.get(
  '/:id/overview',
  asyncHandler(async (req, res) => {
    const site = await Site.findById(req.params.id);
    if (!site) return res.status(404).json({ message: 'Warehouse site not found.' });

    const [docks, forklifts, trucks, shipments, inventory, activity] = await Promise.all([
      Dock.find({ siteId: site._id })
        .sort({ code: 1 })
        .populate('truckId', 'code carrier status type progress')
        .populate('shipmentId', 'code'),
      Forklift.find({ siteId: site._id })
        .sort({ code: 1 })
        .populate('assignedTruckId', 'code carrier status')
        .populate('dockId', 'code label'),
      Truck.find({ siteId: site._id })
        .sort({ createdAt: 1 })
        .populate('dockId', 'code label')
        .populate('shipmentId', 'code'),
      Shipment.find({ siteId: site._id })
        .sort({ createdAt: -1 })
        .populate('truckId', 'code carrier'),
      InventoryItem.find({ siteId: site._id }).sort({ category: 1, name: 1 }),
      Activity.find({ siteId: site._id }).sort({ createdAt: -1 }).limit(8),
    ]);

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
      const current = categoryMap.get(item.category) || { name: item.category, pallets: 0, color: CATEGORY_COLORS[item.category] || '#64748B' };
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
      docks: docks.map((dock) => ({
        id: dock.id,
        code: dock.code,
        label: dock.label,
        status: dock.status,
        truck: dock.truckId?.code
          ? {
              id: dock.truckId.id,
              code: dock.truckId.code,
              carrier: dock.truckId.carrier,
              status: dock.truckId.status,
              type: dock.truckId.type,
              progress: dock.truckId.progress,
            }
          : null,
        shipment: dock.shipmentId?.code
          ? { id: dock.shipmentId.id, code: dock.shipmentId.code }
          : null,
      })),
      forklifts: forklifts.map((forklift) => ({
        id: forklift.id,
        code: forklift.code,
        name: forklift.name,
        operator: forklift.operator,
        status: forklift.status,
        battery: Math.round(forklift.battery),
        speed: forklift.speed,
        movesToday: forklift.movesToday,
        position: forklift.position,
        dock: forklift.dockId?.code
          ? { id: forklift.dockId.id, code: forklift.dockId.code, label: forklift.dockId.label }
          : null,
        assignedTruck: forklift.assignedTruckId?.code
          ? {
              id: forklift.assignedTruckId.id,
              code: forklift.assignedTruckId.code,
              carrier: forklift.assignedTruckId.carrier,
              status: forklift.assignedTruckId.status,
            }
          : null,
      })),
      trucks: trucks.map((truck) => ({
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
        dock: truck.dockId?.code
          ? { id: truck.dockId.id, code: truck.dockId.code, label: truck.dockId.label }
          : null,
        shipment: truck.shipmentId?.code
          ? { id: truck.shipmentId.id, code: truck.shipmentId.code }
          : null,
      })),
      shipments: sortedShipments.map((shipment) => ({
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
        truck: shipment.truckId?.code
          ? { id: shipment.truckId.id, code: shipment.truckId.code, carrier: shipment.truckId.carrier }
          : null,
      })),
      inventory: inventory.map((item) => item.toJSON()),
      categories,
      activity: activity.map((item) => item.toJSON()),
      meta: {
        generatedAt: new Date().toISOString(),
      },
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const site = await Site.findById(req.params.id);
    if (!site) return res.status(404).json({ message: 'Warehouse site not found.' });
    res.json({ site: site.toJSON() });
  })
);

export default router;
