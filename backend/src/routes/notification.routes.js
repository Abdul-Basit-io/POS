import express from 'express';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../controllers/notification.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
// Importing this here — rather than at the top of some existing module —
// is what registers the Sale/Product/Store hooks below without ever editing
// sale.model.js, product.model.js, or store.model.js. Same lazy-attach
// pattern used by settings.model.js for its Store post-save hook.
import '../hooks/notification.hooks.js';

const router = express.Router();

router.get('/notifications', authenticate, getNotifications);
router.get('/notifications/unread-count', authenticate, getUnreadCount);
router.patch('/notifications/:id/read', authenticate, markAsRead);
router.patch('/notifications/read-all', authenticate, markAllAsRead);
router.delete('/notifications/:id', authenticate, deleteNotification);

export default router;