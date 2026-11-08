import { Router } from 'express';
import { Shipment } from '../models/Shipment.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const STATUS_ORDER = { loading: 0, in_transit: 1, delayed: 2, confirmed: 3, picked: 4, delivered: 5 };

function serialize(shipment) {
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
    truck: shipment.truckId?.code
      ? {
          id: shipment.truckId.id,
          code: shipment.truckId.code,
          carrier: shipment.truckId.carrier,
        }
      : null,
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { siteId, status, q } = req.query;
    const filter = {};
    if (siteId) filter.siteId = siteId;
    if (status && status !== 'all') filter.status = status;
    if (q) {
      const safe = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [{ code: regex }, { customer: regex }, { destination: regex }, { carrier: regex }];
    }

    const shipments = await Shipment.find(filter)
      .populate('truckId', 'code carrier')
      .sort({ createdAt: -1 });

    shipments.sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9));

    const counts = shipments.reduce((acc, shipment) => {
      acc[shipment.status] = (acc[shipment.status] || 0) + 1;
      return acc;
    }, {});

    res.json({ shipments: shipments.map(serialize), counts, total: shipments.length });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const shipment = await Shipment.findById(req.params.id).populate('truckId', 'code carrier');
    if (!shipment) return res.status(404).json({ message: 'Shipment not found.' });
    res.json({ shipment: serialize(shipment) });
  })
);

export default router;
