const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  appointmentId: {
    type: String,
    unique: true,
    required: true
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Patient is required']
  },
  therapist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Therapist is required']
  },
  center: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Center',
    required: [true, 'Center is required']
  },
  appointmentDate: {
    type: Date,
    required: [true, 'Appointment date is required']
  },
  appointmentTime: {
    type: String,
    required: [true, 'Appointment time is required']
  },
  endTime: {
    type: String,
    required: true
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Duration is required'],
    min: [15, 'Duration must be at least 15 minutes']
  },
  service: {
    name: {
      type: String,
      required: [true, 'Service name is required']
    },
    category: {
      type: String,
      enum: ['panchakarma', 'consultation', 'therapy', 'wellness', 'diagnostic'],
      required: true
    },
    description: String,
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [0, 'Price cannot be negative']
    }
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show', 'rescheduled'],
    default: 'scheduled'
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  reasonForVisit: {
    type: String,
    maxlength: [500, 'Reason for visit must be less than 500 characters']
  },
  symptoms: [{
    type: String
  }],
  preferredLanguage: {
    type: String,
    default: 'English'
  },
  isFirstVisit: {
    type: Boolean,
    default: false
  },
  bookingSource: {
    type: String,
    enum: ['online', 'phone', 'walk-in', 'referral', 'admin'],
    default: 'online'
  },
  payment: {
    amount: {
      type: Number,
      required: true,
      min: [0, 'Payment amount cannot be negative']
    },
    currency: {
      type: String,
      default: 'INR'
    },
    method: {
      type: String,
      enum: ['cash', 'card', 'online', 'insurance', 'pending'],
      default: 'pending'
    },
    transactionId: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded', 'partially-refunded'],
      default: 'pending'
    },
    paidAt: Date,
    refundAmount: {
      type: Number,
      default: 0
    },
    refundReason: String,
    refundedAt: Date
  },
  insurance: {
    hasInsurance: {
      type: Boolean,
      default: false
    },
    provider: String,
    policyNumber: String,
    coverageAmount: Number,
    copayAmount: Number
  },
  reminders: [{
    type: {
      type: String,
      enum: ['sms', 'email', 'push', 'call'],
      required: true
    },
    scheduledFor: {
      type: Date,
      required: true
    },
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: Date,
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'cancelled'],
      default: 'pending'
    }
  }],
  notes: [{
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['patient', 'therapist', 'admin'],
      required: true
    },
    note: {
      type: String,
      required: true,
      maxlength: [1000, 'Note must be less than 1000 characters']
    },
    isPrivate: {
      type: Boolean,
      default: false
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  followUp: {
    isRequired: {
      type: Boolean,
      default: false
    },
    suggestedDate: Date,
    reason: String,
    status: {
      type: String,
      enum: ['pending', 'scheduled', 'completed', 'not-needed'],
      default: 'pending'
    }
  },
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date,
    reason: String,
    cancellationFee: {
      type: Number,
      default: 0
    },
    refundEligible: {
      type: Boolean,
      default: true
    }
  },
  rescheduling: {
    rescheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rescheduledAt: Date,
    previousDate: Date,
    previousTime: String,
    reason: String,
    reschedulingFee: {
      type: Number,
      default: 0
    }
  },
  checkIn: {
    checkedInAt: Date,
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    waitingTime: Number // in minutes
  },
  checkOut: {
    checkedOutAt: Date,
    actualDuration: Number, // in minutes
    nextAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    }
  },
  rating: {
    patientRating: {
      score: {
        type: Number,
        min: 1,
        max: 5
      },
      review: String,
      ratedAt: Date
    },
    therapistRating: {
      score: {
        type: Number,
        min: 1,
        max: 5
      },
      review: String,
      ratedAt: Date
    }
  },
  metadata: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    ipAddress: String,
    userAgent: String,
    deviceInfo: String
  }
}, {
  timestamps: true
});

// Index for better query performance
appointmentSchema.index({ patient: 1, appointmentDate: 1 });
appointmentSchema.index({ therapist: 1, appointmentDate: 1 });
appointmentSchema.index({ center: 1, appointmentDate: 1 });
appointmentSchema.index({ appointmentDate: 1, status: 1 });
appointmentSchema.index({ appointmentId: 1 });
appointmentSchema.index({ status: 1 });

// Pre-save middleware to generate appointment ID
appointmentSchema.pre('save', async function(next) {
  if (!this.appointmentId) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    // Count appointments for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const count = await this.constructor.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow }
    });
    
    const sequence = String(count + 1).padStart(4, '0');
    this.appointmentId = `APT${year}${month}${day}${sequence}`;
  }
  
  // Calculate end time if not provided
  if (!this.endTime && this.appointmentTime && this.duration) {
    const [hours, minutes] = this.appointmentTime.split(':').map(Number);
    const endDate = new Date();
    endDate.setHours(hours, minutes + this.duration);
    this.endTime = endDate.toTimeString().slice(0, 5);
  }
  
  next();
});

// Virtual for appointment date and time combined
appointmentSchema.virtual('fullDateTime').get(function() {
  const date = this.appointmentDate.toISOString().split('T')[0];
  return `${date} ${this.appointmentTime}`;
});

// Method to check if appointment is today
appointmentSchema.methods.isToday = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const appointmentDay = new Date(this.appointmentDate);
  appointmentDay.setHours(0, 0, 0, 0);
  return today.getTime() === appointmentDay.getTime();
};

// Method to check if appointment can be cancelled
appointmentSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const appointmentDateTime = new Date(this.appointmentDate);
  const [hours, minutes] = this.appointmentTime.split(':').map(Number);
  appointmentDateTime.setHours(hours, minutes);
  
  // Can be cancelled if appointment is more than 24 hours away
  const hoursUntilAppointment = (appointmentDateTime - now) / (1000 * 60 * 60);
  return hoursUntilAppointment > 24 && !['completed', 'cancelled', 'no-show'].includes(this.status);
};

// Method to check if appointment can be rescheduled
appointmentSchema.methods.canBeRescheduled = function() {
  const now = new Date();
  const appointmentDateTime = new Date(this.appointmentDate);
  const [hours, minutes] = this.appointmentTime.split(':').map(Number);
  appointmentDateTime.setHours(hours, minutes);
  
  // Can be rescheduled if appointment is more than 12 hours away
  const hoursUntilAppointment = (appointmentDateTime - now) / (1000 * 60 * 60);
  return hoursUntilAppointment > 12 && !['completed', 'cancelled', 'no-show'].includes(this.status);
};

// Static method to find upcoming appointments
appointmentSchema.statics.findUpcoming = function(userId, userRole) {
  const query = {
    appointmentDate: { $gte: new Date() },
    status: { $in: ['scheduled', 'confirmed'] }
  };
  
  if (userRole === 'patient') {
    query.patient = userId;
  } else if (userRole === 'therapist') {
    query.therapist = userId;
  }
  
  return this.find(query)
    .populate('patient', 'firstName lastName phone')
    .populate('therapist', 'firstName lastName')
    .populate('center', 'name address')
    .sort({ appointmentDate: 1, appointmentTime: 1 });
};

// Static method to find appointments by date range
appointmentSchema.statics.findByDateRange = function(startDate, endDate, centerId = null) {
  const query = {
    appointmentDate: {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    }
  };
  
  if (centerId) {
    query.center = centerId;
  }
  
  return this.find(query)
    .populate('patient', 'firstName lastName phone')
    .populate('therapist', 'firstName lastName')
    .populate('center', 'name')
    .sort({ appointmentDate: 1, appointmentTime: 1 });
};

module.exports = mongoose.model('Appointment', appointmentSchema);
