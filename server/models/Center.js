const mongoose = require('mongoose');

const centerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Center name is required'],
    trim: true,
    maxlength: [100, 'Center name must be less than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description must be less than 500 characters']
  },
  registrationNumber: {
    type: String,
    required: [true, 'Registration number is required'],
    unique: true,
    trim: true
  },
  contactInfo: {
    email: {
      type: String,
      required: [true, 'Email is required'],
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\d{10}$/, 'Please enter a valid 10-digit phone number']
    },
    alternatePhone: {
      type: String,
      match: [/^\d{10}$/, 'Please enter a valid 10-digit phone number']
    },
    website: String
  },
  address: {
    street: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    zipCode: {
      type: String,
      required: true
    },
    country: {
      type: String,
      default: 'India'
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  servicesOffered: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    price: {
      min: Number,
      max: Number
    },
    duration: Number, // in minutes
    category: {
      type: String,
      enum: ['panchakarma', 'consultation', 'therapy', 'wellness', 'diagnostic']
    }
  }],
  therapists: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  facilities: [{
    name: String,
    description: String,
    isAvailable: {
      type: Boolean,
      default: true
    }
  }],
  operatingHours: [{
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true
    },
    openTime: {
      type: String,
      required: true
    },
    closeTime: {
      type: String,
      required: true
    },
    isClosed: {
      type: Boolean,
      default: false
    }
  }],
  certifications: [{
    name: {
      type: String,
      required: true
    },
    issuingAuthority: String,
    issueDate: Date,
    expiryDate: Date,
    certificateNumber: String,
    status: {
      type: String,
      enum: ['active', 'expired', 'pending', 'revoked'],
      default: 'active'
    },
    documentUrl: String
  }],
  complianceStatus: {
    overallStatus: {
      type: String,
      enum: ['compliant', 'non-compliant', 'under-review', 'pending'],
      default: 'pending'
    },
    lastAuditDate: Date,
    nextAuditDate: Date,
    complianceScore: {
      type: Number,
      min: 0,
      max: 100
    },
    issues: [{
      description: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      },
      reportedDate: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['open', 'in-progress', 'resolved'],
        default: 'open'
      },
      dueDate: Date
    }]
  },
  statistics: {
    totalPatients: {
      type: Number,
      default: 0
    },
    totalAppointments: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    monthlyRevenue: {
      type: Number,
      default: 0
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDate: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  images: [{
    url: String,
    caption: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  socialMedia: {
    facebook: String,
    instagram: String,
    twitter: String,
    linkedin: String
  },
  establishedYear: Number,
  totalStaff: Number,
  specializations: [{
    type: String,
    enum: [
      'Panchakarma',
      'Ayurvedic Medicine',
      'Yoga Therapy',
      'Marma Therapy',
      'Abhyanga',
      'Shirodhara',
      'Nasya',
      'Basti',
      'Raktamokshana',
      'Swedana',
      'Consultation',
      'Pulse Diagnosis'
    ]
  }],
  adminNotes: [{
    note: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Index for better query performance
centerSchema.index({ 'address.city': 1 });
centerSchema.index({ 'address.state': 1 });
centerSchema.index({ specializations: 1 });
centerSchema.index({ isActive: 1 });
centerSchema.index({ isVerified: 1 });
centerSchema.index({ 'complianceStatus.overallStatus': 1 });

// Virtual for full address
centerSchema.virtual('fullAddress').get(function() {
  return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}, ${this.address.country}`;
});

// Method to update statistics
centerSchema.methods.updateStatistics = async function() {
  const Appointment = mongoose.model('Appointment');
  const Feedback = mongoose.model('Feedback');
  
  // Count total appointments
  const appointmentCount = await Appointment.countDocuments({ center: this._id });
  
  // Count unique patients
  const uniquePatients = await Appointment.distinct('patient', { center: this._id });
  
  // Calculate average rating
  const feedbackStats = await Feedback.aggregate([
    { $match: { center: this._id } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, totalReviews: { $sum: 1 } } }
  ]);
  
  this.statistics.totalAppointments = appointmentCount;
  this.statistics.totalPatients = uniquePatients.length;
  
  if (feedbackStats.length > 0) {
    this.statistics.averageRating = Math.round(feedbackStats[0].avgRating * 10) / 10;
    this.statistics.totalReviews = feedbackStats[0].totalReviews;
  }
  
  return this.save();
};

// Static method to find centers by location
centerSchema.statics.findByLocation = function(city, state) {
  return this.find({
    'address.city': new RegExp(city, 'i'),
    'address.state': new RegExp(state, 'i'),
    isActive: true,
    isVerified: true
  });
};

// Static method to find centers with compliance issues
centerSchema.statics.findWithComplianceIssues = function() {
  return this.find({
    'complianceStatus.overallStatus': { $in: ['non-compliant', 'under-review'] }
  });
};

module.exports = mongoose.model('Center', centerSchema);
