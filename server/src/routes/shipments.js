import { Router } from 'express';
import { findById, indexById, store } from '../store/memory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const STATUS_ORDER = { loading: 0, in_transit: 1, delayed: 2, confirmed: 3, picked: 4, delivered: 5 };

function serialize(shipment, truck) {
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
    truck: truck
      ? {
          id: truck.id,
          code: truck.code,
          carrier: truck.carrier,
        }
      : null,
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { siteId, status, q } = req.query;
    const regex = q
      ? new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : null;

    const shipments = store.shipments
      .filter((item) => {
        if (siteId && item.siteId !== String(siteId)) return false;
        if (status && status !== 'all' && item.status !== String(status)) return false;
        if (
          regex &&
          !regex.test(item.code) &&
          !regex.test(item.customer) &&
          !regex.test(item.destination) &&
          !regex.test(item.carrier)
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9) ||
          new Date(b.createdAt) - new Date(a.createdAt)
      );

    const truckById = indexById(store.trucks);
    const counts = shipments.reduce((acc, shipment) => {
      acc[shipment.status] = (acc[shipment.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      shipments: shipments.map((shipment) =>
        serialize(shipment, shipment.truckId ? truckById.get(shipment.truckId) : null)
      ),
      counts,
      total: shipments.length,
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const shipment = findById(store.shipments, req.params.id);
    if (!shipment) return res.status(404).json({ message: 'Shipment not found.' });
    const truck = shipment.truckId ? findById(store.trucks, shipment.truckId) : null;
    res.json({ shipment: serialize(shipment, truck) });
  })
);

export default router;
