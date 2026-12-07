import { Router } from 'express';
import { z } from 'zod';
import { findById, serializeInventory, store } from '../store/memory.js';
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
    const regex = q ? new RegExp(escapeRegex(String(q).trim()), 'i') : null;

    const items = store.inventory
      .filter((item) => {
        if (siteId && item.siteId !== String(siteId)) return false;
        if (category && category !== 'all' && item.category !== String(category)) return false;
        if (regex && !regex.test(item.name) && !regex.test(item.sku) && !regex.test(item.location)) {
          return false;
        }
        if (lowStock === 'true' && item.quantity > item.reorderPoint) return false;
        return true;
      })
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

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
      items: items.map(serializeInventory),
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
    const item = findById(store.inventory, req.params.id);
    if (!item) return res.status(404).json({ message: 'Inventory item not found.' });

    if (req.body.quantity !== undefined) {
      item.quantity = req.body.quantity;
      item.pallets = Math.ceil(item.quantity / (item.unitsPerPallet || 1));
      item.lastCountedAt = new Date();
    }
    if (req.body.reorderPoint !== undefined) {
      item.reorderPoint = req.body.reorderPoint;
    }
    item.updatedAt = new Date();

    res.json({ item: serializeInventory(item) });
  })
);

export default router;
