const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required']
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    maxlength: [100, 'Title must be less than 100 characters']
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    maxlength: [500, 'Message must be less than 500 characters']
  },
  type: {
    type: String,
    required: true,
    enum: [
      'appointment_reminder',
      'appointment_confirmation',
      'appointment_cancellation',
      'appointment_rescheduled',
      'payment_reminder',
      'payment_confirmation',
      'treatment_follow_up',
      'medication_reminder',
      'center_verification',
      'compliance_alert',
      'system_announcement',
      'promotion',
      'feedback_request',
      'emergency_alert',
      'welcome',
      'birthday_wish',
      'seasonal_wellness'
    ]
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  category: {
    type: String,
    enum: ['appointment', 'payment', 'treatment', 'system', 'marketing', 'emergency'],
    required: true
  },
  channels: [{
    type: {
      type: String,
      enum: ['in-app', 'email', 'sms', 'push', 'whatsapp'],
      required: true
    },
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: Date,
    status: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed', 'bounced'],
      default: 'pending'
    },
    error: String,
    deliveryAttempts: {
      type: Number,
      default: 0
    },
    lastAttempt: Date
  }],
  data: {
    // Flexible field for storing notification-specific data
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    },
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Center'
    },
    paymentId: String,
    url: String,
    actionRequired: Boolean,
    expiresAt: Date,
    metadata: mongoose.Schema.Types.Mixed
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'read', 'dismissed', 'failed'],
    default: 'pending'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  isDismissed: {
    type: Boolean,
    default: false
  },
  dismissedAt: Date,
  scheduledFor: {
    type: Date,
    default: Date.now
  },
  expiresAt: Date,
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringPattern: {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly']
    },
    interval: Number, // every N days/weeks/months/years
    daysOfWeek: [Number], // 0-6 for Sunday-Saturday
    dayOfMonth: Number,
    endDate: Date,
    maxOccurrences: Number,
    occurrenceCount: {
      type: Number,
      default: 0
    }
  },
  template: {
    templateId: String,
    variables: mongoose.Schema.Types.Mixed
  },
  personalization: {
    language: {
      type: String,
      default: 'en'
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata'
    },
    customMessage: String
  },
  analytics: {
    opened: {
      type: Boolean,
      default: false
    },
    openedAt: Date,
    clicked: {
      type: Boolean,
      default: false
    },
    clickedAt: Date,
    actionTaken: {
      type: Boolean,
      default: false
    },
    actionTakenAt: Date,
    deviceInfo: String,
    ipAddress: String
  },
  retryPolicy: {
    maxRetries: {
      type: Number,
      default: 3
    },
    retryInterval: {
      type: Number,
      default: 300000 // 5 minutes in milliseconds
    },
    retryCount: {
      type: Number,
      default: 0
    },
    nextRetry: Date
  }
}, {
  timestamps: true
});

// Index for better query performance
notificationSchema.index({ recipient: 1, status: 1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ type: 1, scheduledFor: 1 });
notificationSchema.index({ 'data.appointmentId': 1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ scheduledFor: 1, status: 1 });

// TTL index to auto-delete expired notifications
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for checking if notification is expired
notificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Virtual for checking if notification is overdue
notificationSchema.virtual('isOverdue').get(function() {
  return this.scheduledFor < new Date() && this.status === 'pending';
});

// Pre-save middleware to set default expiry
notificationSchema.pre('save', function(next) {
  // Set default expiry to 30 days from creation if not specified
  if (!this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }
  
  // Set read timestamp if marking as read
  if (this.isModified('isRead') && this.isRead && !this.readAt) {
    this.readAt = new Date();
  }
  
  // Set dismissed timestamp if marking as dismissed
  if (this.isModified('isDismissed') && this.isDismissed && !this.dismissedAt) {
    this.dismissedAt = new Date();
  }
  
  next();
});

// Method to mark notification as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  this.status = 'read';
  return this.save();
};

// Method to mark notification as dismissed
notificationSchema.methods.dismiss = function() {
  this.isDismissed = true;
  this.dismissedAt = new Date();
  return this.save();
};

// Method to check if notification can be sent
notificationSchema.methods.canBeSent = function() {
  const now = new Date();
  return this.scheduledFor <= now && 
         !this.isExpired && 
         this.status === 'pending' &&
         this.retryPolicy.retryCount < this.retryPolicy.maxRetries;
};

// Method to update channel status
notificationSchema.methods.updateChannelStatus = function(channelType, status, error = null) {
  const channel = this.channels.find(c => c.type === channelType);
  if (channel) {
    channel.status = status;
    channel.deliveryAttempts += 1;
    channel.lastAttempt = new Date();
    
    if (status === 'sent' || status === 'delivered') {
      channel.sent = true;
      channel.sentAt = new Date();
    }
    
    if (error) {
      channel.error = error;
    }
  }
  return this.save();
};

// Method to schedule retry
notificationSchema.methods.scheduleRetry = function() {
  if (this.retryPolicy.retryCount < this.retryPolicy.maxRetries) {
    this.retryPolicy.retryCount += 1;
    this.retryPolicy.nextRetry = new Date(Date.now() + this.retryPolicy.retryInterval);
    this.status = 'pending';
  } else {
    this.status = 'failed';
  }
  return this.save();
};

// Static method to find unread notifications
notificationSchema.statics.findUnread = function(userId, limit = 20) {
  return this.find({
    recipient: userId,
    isRead: false,
    isDismissed: false,
    scheduledFor: { $lte: new Date() }
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('sender', 'firstName lastName');
};

// Static method to find notifications by type
notificationSchema.statics.findByType = function(userId, type, limit = 10) {
  return this.find({
    recipient: userId,
    type: type
  })
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to find pending notifications for sending
notificationSchema.statics.findPendingForSending = function() {
  const now = new Date();
  return this.find({
    status: 'pending',
    scheduledFor: { $lte: now },
    $or: [
      { expiresAt: { $gt: now } },
      { expiresAt: { $exists: false } }
    ]
  });
};

// Static method to get notification analytics
notificationSchema.statics.getAnalytics = function(userId, startDate, endDate) {
  const matchQuery = { recipient: userId };
  
  if (startDate && endDate) {
    matchQuery.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }
  
  return this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        readCount: { $sum: { $cond: ['$isRead', 1, 0] } },
        openedCount: { $sum: { $cond: ['$analytics.opened', 1, 0] } },
        clickedCount: { $sum: { $cond: ['$analytics.clicked', 1, 0] } }
      }
    },
    {
      $project: {
        type: '$_id',
        count: 1,
        readCount: 1,
        openedCount: 1,
        clickedCount: 1,
        readRate: { $divide: ['$readCount', '$count'] },
        openRate: { $divide: ['$openedCount', '$count'] },
        clickRate: { $divide: ['$clickedCount', '$count'] }
      }
    }
  ]);
};

// Static method to clean up expired notifications
notificationSchema.statics.cleanupExpired = function() {
  const now = new Date();
  return this.deleteMany({
    expiresAt: { $lt: now }
  });
};

module.exports = mongoose.model('Notification', notificationSchema);
