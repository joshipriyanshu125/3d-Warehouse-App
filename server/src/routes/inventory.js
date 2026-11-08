import { Router } from 'express';
import { z } from 'zod';
import { InventoryItem } from '../models/InventoryItem.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { siteId, q, category, lowStock } = req.query;
    const filter = {};

    if (siteId) filter.siteId = siteId;
    if (category && category !== 'all') filter.category = category;
    if (q) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: regex }, { sku: regex }, { location: regex }];
    }
    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$quantity', '$reorderPoint'] };
    }

    const items = await InventoryItem.find(filter).sort({ category: 1, name: 1 });

    const summary = items.reduce(
      (acc, item) => {
        acc.pallets += item.pallets;
        acc.units += item.quantity;
        if (item.quantity <= item.reorderPoint) acc.lowStock += 1;
        return acc;
      },
      { pallets: 0, units: 0, lowStock: 0 }
    );

    res.json({
      items: items.map((item) => item.toJSON()),
      summary: { ...summary, skus: items.length },
    });
  })
);

router.patch(
  '/:id',
  authorize('admin', 'manager'),
  validate(
    z.object({
      quantity: z.number().int().min(0).optional(),
      reorderPoint: z.number().int().min(0).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Inventory item not found.' });

    if (req.body.quantity !== undefined) {
      item.quantity = req.body.quantity;
      item.pallets = Math.ceil(item.quantity / (item.unitsPerPallet || 1));
      item.lastCountedAt = new Date();
    }
    if (req.body.reorderPoint !== undefined) {
      item.reorderPoint = req.body.reorderPoint;
    }

    await item.save();
    res.json({ item: item.toJSON() });
  })
);

export default router;
