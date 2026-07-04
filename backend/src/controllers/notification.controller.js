import * as notificationService from '../services/notification.service.js';
import {
  getNotificationsQuerySchema,
  notificationIdParamSchema,
} from '../validations/notification.validation.js';

// @desc    Get the current user's notifications (search, paginate, unread-first)
// @route   GET /notifications
// @access  admin, store_owner
export const getNotifications = async (req, res) => {
  try {
    const { page, limit, search } = getNotificationsQuerySchema.parse(req.query);

    const result = await notificationService.getNotifications(req.user.userId, { page, limit, search });

    return res.status(200).json({
      message: 'Notifications fetched successfully.',
      ...result,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Invalid query parameters.' });
    }
    console.error('getNotifications error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching notifications.' });
  }
};

// @desc    Get the current user's unread notification count
// @route   GET /notifications/unread-count
// @access  admin, store_owner
export const getUnreadCount = async (req, res) => {
  try {
    const unread = await notificationService.getUnreadCount(req.user.userId);
    return res.status(200).json({ unread });
  } catch (error) {
    console.error('getUnreadCount error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching the unread count.' });
  }
};

// @desc    Mark one notification as read
// @route   PATCH /notifications/:id/read
// @access  admin, store_owner (own notification only)
export const markAsRead = async (req, res) => {
  try {
    const { id } = notificationIdParamSchema.parse(req.params);

    const notification = await notificationService.markAsRead(id, req.user.userId);

    return res.status(200).json({
      message: 'Notification marked as read.',
      notification,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Invalid notification id.' });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('markAsRead error:', error);
    return res.status(500).json({ message: 'Something went wrong while marking the notification as read.' });
  }
};

// @desc    Mark all of the current user's notifications as read
// @route   PATCH /notifications/read-all
// @access  admin, store_owner
export const markAllAsRead = async (req, res) => {
  try {
    await notificationService.markAllAsRead(req.user.userId);
    return res.status(200).json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('markAllAsRead error:', error);
    return res.status(500).json({ message: 'Something went wrong while marking notifications as read.' });
  }
};

// @desc    Delete a single notification
// @route   DELETE /notifications/:id
// @access  admin, store_owner (own notification only)
export const deleteNotification = async (req, res) => {
  try {
    const { id } = notificationIdParamSchema.parse(req.params);

    await notificationService.deleteNotification(id, req.user.userId);

    return res.status(200).json({ message: 'Notification deleted successfully.' });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Invalid notification id.' });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('deleteNotification error:', error);
    return res.status(500).json({ message: 'Something went wrong while deleting the notification.' });
  }
};