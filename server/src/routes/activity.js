import { Router } from 'express';
import { Activity } from '../models/Activity.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { siteId } = req.query;
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter = {};
    if (siteId) filter.siteId = siteId;

    const activity = await Activity.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json({ activity: activity.map((item) => item.toJSON()) });
  })
);

export default router;
