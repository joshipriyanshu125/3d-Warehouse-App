import { Router } from 'express';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const siteId = req.query.siteId;
    const filter = {};
    if (siteId) filter.siteId = siteId;

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(20);
    const unread = notifications.filter((item) => !item.read).length;

    res.json({ notifications: notifications.map((item) => item.toJSON()), unread });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const siteId = req.query.siteId;
    const filter = { read: false };
    if (siteId) filter.siteId = siteId;
    await Notification.updateMany(filter, { $set: { read: true } });
    res.json({ message: 'All notifications marked as read.' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { $set: { read: true } },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found.' });
    res.json({ notification: notification.toJSON() });
  })
);

export default router;
