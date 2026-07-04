import Notification from '../models/notification.model.js';
import {
  emitNotificationNew,
  emitNotificationRead,
  emitNotificationReadAll,
} from '../utils/notificationEmitter.js';

// @desc  Persist a notification and push it in real time. This is the single
//        entry point every other part of the system (controllers, or the
//        cross-module hooks in notification.hooks.js) must go through — it's
//        what guarantees "Notification Service should use Notification
//        Emitter" and "Controllers must NOT emit socket events directly".
export const createNotification = async ({ title, message, type, recipient, store, metadata }) => {
  const notification = await Notification.create({
    title,
    message,
    type,
    recipient,
    store,
    metadata: metadata || {},
  });

  emitNotificationNew(notification);

  return notification;
};

// @desc  Fetch the current user's notifications — unread first, newest first,
//        with search + pagination. Always scoped to req.user.userId: this is
//        the enforcement point for "Never expose notifications of another
//        user" — admins see only their OWN notifications here, same as
//        store_owners, since `recipient` (not `store`) is the tenancy key
//        for this module.
export const getNotifications = async (userId, { page, limit, search }) => {
  const query = { recipient: userId };

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { message: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;

  // isRead: 1 ascending puts `false` (0) before `true` (1) — unread first —
  // then createdAt descending for newest-first within each read-state bucket.
  const [notifications, totalNotifications] = await Promise.all([
    Notification.find(query)
      .sort({ isRead: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(query),
  ]);

  return {
    notifications,
    totalNotifications,
    currentPage: page,
    totalPages: Math.ceil(totalNotifications / limit) || 1,
  };
};

// @desc  Unread count badge for the current user.
export const getUnreadCount = async (userId) => {
  const unread = await Notification.countDocuments({ recipient: userId, isRead: false });
  return unread;
};

// @desc  Mark a single notification as read. Throws 404/403 via error.statusCode
//        for the controller to translate directly, matching the pattern used
//        by assertCategoryAccess / assertProductAccess elsewhere in the project.
export const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    const error = new Error('Notification not found.');
    error.statusCode = 404;
    throw error;
  }

  if (notification.recipient.toString() !== userId.toString()) {
    const error = new Error('You are not authorized to access another user\'s notification.');
    error.statusCode = 403;
    throw error;
  }

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  emitNotificationRead(userId, notification._id);

  return notification;
};

// @desc  Mark every unread notification belonging to the current user as read.
export const markAllAsRead = async (userId) => {
  await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true } }
  );

  emitNotificationReadAll(userId);
};

// @desc  Delete a single notification (ownership-checked, same as markAsRead).
export const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    const error = new Error('Notification not found.');
    error.statusCode = 404;
    throw error;
  }

  if (notification.recipient.toString() !== userId.toString()) {
    const error = new Error('You are not authorized to access another user\'s notification.');
    error.statusCode = 403;
    throw error;
  }

  await Notification.findByIdAndDelete(notificationId);
};