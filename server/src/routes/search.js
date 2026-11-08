import { Router } from 'express';
import { Site } from '../models/Site.js';
import { Dock } from '../models/Dock.js';
import { Truck } from '../models/Truck.js';
import { Forklift } from '../models/Forklift.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { Shipment } from '../models/Shipment.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = String(req.query.q || '').trim();
    const siteId = req.query.siteId;
    if (query.length < 1) return res.json({ results: [] });

    const regex = new RegExp(escapeRegex(query), 'i');
    const siteFilter = siteId ? { siteId } : {};

    const [sites, trucks, forklifts, shipments, inventory, docks] = await Promise.all([
      Site.find({ $or: [{ code: regex }, { name: regex }, { city: regex }] }).limit(5),
      Truck.find({ ...siteFilter, $or: [{ code: regex }, { carrier: regex }, { driver: regex }] })
        .populate('siteId', 'code name')
        .limit(5),
      Forklift.find({ ...siteFilter, $or: [{ code: regex }, { operator: regex }, { name: regex }] })
        .populate('siteId', 'code name')
        .limit(5),
      Shipment.find({ ...siteFilter, $or: [{ code: regex }, { customer: regex }, { destination: regex }] })
        .populate('siteId', 'code name')
        .limit(5),
      InventoryItem.find({ ...siteFilter, $or: [{ sku: regex }, { name: regex }, { location: regex }] })
        .populate('siteId', 'code name')
        .limit(5),
      Dock.find({ ...siteFilter, $or: [{ code: regex }, { label: regex }] })
        .populate('siteId', 'code name')
        .limit(5),
    ]);

    const results = [
      ...sites.map((site) => ({
        kind: 'site',
        id: site.id,
        title: site.name,
        subtitle: `${site.code} · ${site.city}, ${site.region}`,
        meta: `${site.capacityPercent}% full`,
        siteId: site.id,
        siteCode: site.code,
      })),
      ...trucks.map((truck) => ({
        kind: 'truck',
        id: truck.id,
        title: truck.code,
        subtitle: `${truck.carrier} · ${truck.status.replace('_', ' ')}`,
        meta: truck.siteId?.code,
        siteId: truck.siteId?.id,
        siteCode: truck.siteId?.code,
      })),
      ...forklifts.map((forklift) => ({
        kind: 'forklift',
        id: forklift.id,
        title: forklift.code,
        subtitle: `${forklift.operator} · ${forklift.status}`,
        meta: forklift.siteId?.code,
        siteId: forklift.siteId?.id,
        siteCode: forklift.siteId?.code,
      })),
      ...shipments.map((shipment) => ({
        kind: 'shipment',
        id: shipment.id,
        title: shipment.code,
        subtitle: `${shipment.customer} · ${shipment.destination}`,
        meta: shipment.status.replace('_', ' '),
        siteId: shipment.siteId?.id,
        siteCode: shipment.siteId?.code,
      })),
      ...inventory.map((item) => ({
        kind: 'inventory',
        id: item.id,
        title: item.name,
        subtitle: `${item.sku} · ${item.location}`,
        meta: `${item.quantity.toLocaleString()} units`,
        siteId: item.siteId?.id,
        siteCode: item.siteId?.code,
      })),
      ...docks.map((dock) => ({
        kind: 'dock',
        id: dock.id,
        title: `${dock.label}`,
        subtitle: `${dock.code} · ${dock.status}`,
        meta: dock.siteId?.code,
        siteId: dock.siteId?.id,
        siteCode: dock.siteId?.code,
      })),
    ];

    res.json({ results });
  })
);

export default router;
