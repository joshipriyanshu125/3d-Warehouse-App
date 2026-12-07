import { Router } from 'express';
import { serializeRecord, store } from '../store/memory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { siteId } = req.query;
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const activity = store.activities
      .filter((item) => !siteId || item.siteId === String(siteId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);

    res.json({ activity: activity.map(serializeRecord) });
  })
);

export default router;
