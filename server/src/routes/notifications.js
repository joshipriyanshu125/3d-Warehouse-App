import { Router } from 'express';
import { findById, serializeRecord, store } from '../store/memory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const notifications = store.notifications
      .filter((item) => !siteId || item.siteId === siteId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20);
    const unread = notifications.filter((item) => !item.read).length;

    res.json({ notifications: notifications.map(serializeRecord), unread });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const now = new Date();
    for (const item of store.notifications) {
      if (!item.read && (!siteId || item.siteId === siteId)) {
        item.read = true;
        item.updatedAt = now;
      }
    }
    res.json({ message: 'All notifications marked as read.' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notification = findById(store.notifications, req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found.' });
    notification.read = true;
    notification.updatedAt = new Date();
    res.json({ notification: serializeRecord(notification) });
  })
);

export default router;
