import { Notification } from "../models/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * GET /api/notifications
 * Retrieves notifications for the logged in user along with total unread count.
 */
export const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  res.json({
    success: true,
    notifications,
    unreadCount,
  });
});

/**
 * PATCH /api/notifications/:id/read
 * Marks a specific notification as read.
 */
export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  notification.isRead = true;
  await notification.save();

  res.json({
    success: true,
    notification,
  });
});

/**
 * PATCH /api/notifications/read-all
 * Marks all notifications for the user as read.
 */
export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({
    success: true,
    message: "All notifications marked as read",
  });
});

/**
 * DELETE /api/notifications/:id
 * Removes a notification for the logged in user.
 */
export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await Notification.deleteOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (result.deletedCount === 0) {
    throw new ApiError(404, "Notification not found");
  }

  res.json({
    success: true,
    message: "Notification removed",
  });
});
