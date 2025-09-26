const express = require('express');
const router = express.Router();
const { 
  authenticate, 
  authorize 
} = require('../middleware/auth');
const { Notification } = require('../models');
const socketService = require('../services/socketService');

// @desc    Get user's notifications
// @route   GET /api/notifications
// @access  Private
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      isRead, 
      type, 
      category,
      priority 
    } = req.query;

    let query = { recipient: req.user._id };
    
    if (isRead !== undefined) query.isRead = isRead === 'true';
    if (type) query.type = type;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    // Only show notifications that are scheduled for now or earlier
    query.scheduledFor = { $lte: new Date() };

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1, priority: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
      scheduledFor: { $lte: new Date() }
    });

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      code: 'FETCH_NOTIFICATIONS_ERROR'
    });
  }
});

// @desc    Get single notification
// @route   GET /api/notifications/:id
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
        code: 'NOTIFICATION_NOT_FOUND'
      });
    }

    // Check if user owns this notification
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    res.json({
      success: true,
      data: { notification }
    });
  } catch (error) {
    console.error('Get notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification',
      code: 'FETCH_NOTIFICATION_ERROR'
    });
  }
});

// @desc    Create notification (Admin/System only)
// @route   POST /api/notifications
// @access  Private (Admin/Govt)
router.post('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const {
      recipientId,
      title,
      message,
      type,
      priority = 'normal',
      category,
      channels = [{ type: 'in-app' }],
      data,
      scheduledFor
    } = req.body;

    // Validate required fields
    if (!recipientId || !title || !message || !type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: recipientId, title, message, type',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const notification = new Notification({
      recipient: recipientId,
      title,
      message,
      type,
      priority,
      category,
      channels,
      data,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
      createdBy: req.user._id
    });

    await notification.save();

    // Send real-time notification if scheduled for now
    const now = new Date();
    const scheduledTime = new Date(notification.scheduledFor);
    
    if (scheduledTime <= now) {
      if (socketService.isUserConnected(recipientId)) {
        await socketService.sendNotification(recipientId, notification);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: { notification }
    });
  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create notification',
      code: 'CREATE_NOTIFICATION_ERROR'
    });
  }
});

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
        code: 'NOTIFICATION_NOT_FOUND'
      });
    }

    // Check if user owns this notification
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: { notification }
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      code: 'MARK_READ_ERROR'
    });
  }
});

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
router.put('/read-all', authenticate, async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { 
        recipient: req.user._id, 
        isRead: false,
        scheduledFor: { $lte: new Date() }
      },
      { 
        isRead: true, 
        readAt: new Date() 
      }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} notifications marked as read`,
      data: { modifiedCount: result.modifiedCount }
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notifications as read',
      code: 'MARK_ALL_READ_ERROR'
    });
  }
});

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
        code: 'NOTIFICATION_NOT_FOUND'
      });
    }

    // Check if user owns this notification or is admin
    const isOwner = notification.recipient.toString() === req.user._id.toString();
    const isAdmin = ['admin', 'govt'].includes(req.user.role);
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    await Notification.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      code: 'DELETE_NOTIFICATION_ERROR'
    });
  }
});

// @desc    Get notification statistics (Admin only)
// @route   GET /api/notifications/stats
// @access  Private (Admin/Govt)
router.get('/stats', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateQuery = {};
    if (startDate || endDate) {
      dateQuery.createdAt = {};
      if (startDate) dateQuery.createdAt.$gte = new Date(startDate);
      if (endDate) dateQuery.createdAt.$lte = new Date(endDate);
    }

    // Notification statistics by type
    const notificationsByType = await Notification.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Notification statistics by priority
    const notificationsByPriority = await Notification.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    // Read vs Unread statistics
    const readStats = await Notification.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: '$isRead',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalNotifications = await Notification.countDocuments(dateQuery);

    // Delivery statistics by channel
    const channelStats = await Notification.aggregate([
      { $match: dateQuery },
      { $unwind: '$channels' },
      {
        $group: {
          _id: '$channels.type',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalNotifications,
        notificationsByType,
        notificationsByPriority,
        readStats,
        channelStats
      }
    });
  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification statistics',
      code: 'FETCH_NOTIFICATION_STATS_ERROR'
    });
  }
});

// @desc    Send bulk notifications (Admin only)
// @route   POST /api/notifications/bulk
// @access  Private (Admin/Govt)
router.post('/bulk', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const {
      recipientIds,
      title,
      message,
      type,
      priority = 'normal',
      category,
      channels = [{ type: 'in-app' }],
      data,
      scheduledFor
    } = req.body;

    // Validate required fields
    if (!recipientIds || !Array.isArray(recipientIds) || recipientIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of recipient IDs',
        code: 'MISSING_RECIPIENTS'
      });
    }

    if (!title || !message || !type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: title, message, type',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const notifications = recipientIds.map(recipientId => ({
      recipient: recipientId,
      title,
      message,
      type,
      priority,
      category,
      channels,
      data,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
      createdBy: req.user._id
    }));

    const createdNotifications = await Notification.insertMany(notifications);

    // Send real-time notifications if scheduled for now
    const now = new Date();
    const scheduledTime = scheduledFor ? new Date(scheduledFor) : now;
    
    if (scheduledTime <= now) {
      for (const recipientId of recipientIds) {
        if (socketService.isUserConnected(recipientId)) {
          const notification = createdNotifications.find(n => 
            n.recipient.toString() === recipientId
          );
          if (notification) {
            await socketService.sendNotification(recipientId, notification);
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      message: `${createdNotifications.length} notifications created successfully`,
      data: { 
        count: createdNotifications.length,
        notifications: createdNotifications 
      }
    });
  } catch (error) {
    console.error('Create bulk notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create bulk notifications',
      code: 'CREATE_BULK_NOTIFICATIONS_ERROR'
    });
  }
});

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
      scheduledFor: { $lte: new Date() }
    });

    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      code: 'FETCH_UNREAD_COUNT_ERROR'
    });
  }
});

module.exports = router;