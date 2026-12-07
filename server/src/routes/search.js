import { Router } from 'express';
import { indexById, serializeSite, store } from '../store/memory.js';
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
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    if (query.length < 1) return res.json({ results: [] });

    const regex = new RegExp(escapeRegex(query), 'i');
    const siteById = indexById(store.sites);
    const matchesSite = (item) => !siteId || item.siteId === siteId;

    const sites = store.sites
      .filter((site) => regex.test(site.code) || regex.test(site.name) || regex.test(site.city))
      .slice(0, 5)
      .map(serializeSite);

    const trucks = store.trucks
      .filter(
        (truck) =>
          matchesSite(truck) &&
          (regex.test(truck.code) || regex.test(truck.carrier) || regex.test(truck.driver))
      )
      .slice(0, 5);

    const forklifts = store.forklifts
      .filter(
        (forklift) =>
          matchesSite(forklift) &&
          (regex.test(forklift.code) || regex.test(forklift.operator) || regex.test(forklift.name))
      )
      .slice(0, 5);

    const shipments = store.shipments
      .filter(
        (shipment) =>
          matchesSite(shipment) &&
          (regex.test(shipment.code) || regex.test(shipment.customer) || regex.test(shipment.destination))
      )
      .slice(0, 5);

    const inventory = store.inventory
      .filter(
        (item) =>
          matchesSite(item) &&
          (regex.test(item.sku) || regex.test(item.name) || regex.test(item.location))
      )
      .slice(0, 5);

    const docks = store.docks
      .filter((dock) => matchesSite(dock) && (regex.test(dock.code) || regex.test(dock.label)))
      .slice(0, 5);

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
      ...trucks.map((truck) => {
        const site = siteById.get(truck.siteId);
        return {
          kind: 'truck',
          id: truck.id,
          title: truck.code,
          subtitle: `${truck.carrier} · ${truck.status.replace('_', ' ')}`,
          meta: site?.code,
          siteId: site?.id,
          siteCode: site?.code,
        };
      }),
      ...forklifts.map((forklift) => {
        const site = siteById.get(forklift.siteId);
        return {
          kind: 'forklift',
          id: forklift.id,
          title: forklift.code,
          subtitle: `${forklift.operator} · ${forklift.status}`,
          meta: site?.code,
          siteId: site?.id,
          siteCode: site?.code,
        };
      }),
      ...shipments.map((shipment) => {
        const site = siteById.get(shipment.siteId);
        return {
          kind: 'shipment',
          id: shipment.id,
          title: shipment.code,
          subtitle: `${shipment.customer} · ${shipment.destination}`,
          meta: shipment.status.replace('_', ' '),
          siteId: site?.id,
          siteCode: site?.code,
        };
      }),
      ...inventory.map((item) => {
        const site = siteById.get(item.siteId);
        return {
          kind: 'inventory',
          id: item.id,
          title: item.name,
          subtitle: `${item.sku} · ${item.location}`,
          meta: `${item.quantity.toLocaleString()} units`,
          siteId: site?.id,
          siteCode: site?.code,
        };
      }),
      ...docks.map((dock) => {
        const site = siteById.get(dock.siteId);
        return {
          kind: 'dock',
          id: dock.id,
          title: `${dock.label}`,
          subtitle: `${dock.code} · ${dock.status}`,
          meta: site?.code,
          siteId: site?.id,
          siteCode: site?.code,
        };
      }),
    ];

    res.json({ results });
  })
);

export default router;
