// const mongoose = require('mongoose');

// const feedbackSchema = new mongoose.Schema({
//   type: {
//     type: String,
//     required: true,
//     enum: ['appointment', 'center', 'therapist', 'service', 'platform', 'complaint']
//   },
//   // References
//   patient: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: [true, 'Patient is required']
//   },
//   appointment: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Appointment'
//   },
//   center: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Center'
//   },
//   therapist: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User'
//   },
//   // Basic feedback information
//   title: {
//     type: String,
//     required: [true, 'Feedback title is required'],
//     maxlength: [100, 'Title must be less than 100 characters']
//   },
//   description: {
//     type: String,
//     required: [true, 'Feedback description is required'],
//     maxlength: [1000, 'Description must be less than 1000 characters']
//   },
//   // Overall ratings
//   overallRating: {
//     type: Number,
//     required: [true, 'Overall rating is required'],
//     min: [1, 'Rating must be at least 1'],
//     max: [5, 'Rating cannot exceed 5']
//   },
//   // Detailed ratings
//   ratings: {
//     serviceQuality: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     staffBehavior: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     cleanliness: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     facilities: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     punctuality: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     valueForMoney: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     communication: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     followUpCare: {
//       type: Number,
//       min: 1,
//       max: 5
//     }
//   },
//   // Service-specific feedback
//   serviceDetails: {
//     treatmentEffectiveness: {
//       type: String,
//       enum: ['excellent', 'good', 'average', 'poor', 'very-poor']
//     },
//     therapistExpertise: {
//       type: String,
//       enum: ['excellent', 'good', 'average', 'poor', 'very-poor']
//     },
//     comfortLevel: {
//       type: String,
//       enum: ['very-comfortable', 'comfortable', 'neutral', 'uncomfortable', 'very-uncomfortable']
//     },
//     painReduction: {
//       percentage: {
//         type: Number,
//         min: 0,
//         max: 100
//       },
//       description: String
//     },
//     sideEffects: [{
//       type: String
//     }],
//     wouldRecommend: {
//       type: Boolean
//     },
//     recommendationReason: String
//   },
//   // What went well and improvement areas
//   positives: [{
//     type: String,
//     maxlength: [200, 'Each positive point must be less than 200 characters']
//   }],
//   improvements: [{
//     type: String,
//     maxlength: [200, 'Each improvement point must be less than 200 characters']
//   }],
//   // Media attachments
//   attachments: [{
//     type: {
//       type: String,
//       enum: ['image', 'video', 'document']
//     },
//     url: String,
//     filename: String,
//     description: String,
//     uploadedAt: {
//       type: Date,
//       default: Date.now
//     }
//   }],
//   // Verification and moderation
//   isVerified: {
//     type: Boolean,
//     default: false
//   },
//   verifiedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User'
//   },
//   verifiedAt: Date,
//   moderationStatus: {
//     type: String,
//     enum: ['pending', 'approved', 'rejected', 'flagged'],
//     default: 'pending'
//   },
//   moderatedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User'
//   },
//   moderatedAt: Date,
//   moderationNotes: String,
//   // Visibility and publication
//   isPublic: {
//     type: Boolean,
//     default: true
//   },
//   isAnonymous: {
//     type: Boolean,
//     default: false
//   },
//   publishedAt: Date,
//   // Response from center/therapist
//   response: {
//     message: String,
//     respondedBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User'
//     },
//     respondedAt: Date,
//     isPublic: {
//       type: Boolean,
//       default: true
//     }
//   },
//   // Follow-up information
//   followUp: {
//     isResolved: {
//       type: Boolean,
//       default: false
//     },
//     resolutionDate: Date,
//     resolutionDetails: String,
//     patientSatisfiedWithResolution: Boolean,
//     followUpAppointmentScheduled: Boolean,
//     followUpAppointment: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Appointment'
//     }
//   },
//   // Analytics and helpfulness
//   helpfulnessVotes: {
//     helpful: {
//       type: Number,
//       default: 0
//     },
//     notHelpful: {
//       type: Number,
//       default: 0
//     },
//     voters: [{
//       user: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: 'User'
//       },
//       vote: {
//         type: String,
//         enum: ['helpful', 'not-helpful']
//       },
//       votedAt: {
//         type: Date,
//         default: Date.now
//       }
//     }]
//   },
//   // Sentiment analysis (if implemented)
//   sentimentAnalysis: {
//     score: {
//       type: Number,
//       min: -1,
//       max: 1
//     },
//     magnitude: {
//       type: Number,
//       min: 0,
//       max: 1
//     },
//     sentiment: {
//       type: String,
//       enum: ['positive', 'negative', 'neutral', 'mixed']
//     }
//   },
//   // Tags for categorization
//   tags: [{
//     type: String,
//     lowercase: true
//   }],
//   // Priority for admin attention
//   priority: {
//     type: String,
//     enum: ['low', 'normal', 'high', 'urgent'],
//     default: 'normal'
//   },
//   // Internal tracking
//   ticketNumber: {
//     type: String,
//     unique: true
//   },
//   category: {
//     type: String,
//     enum: ['praise', 'suggestion', 'complaint', 'technical-issue', 'billing-issue', 'other']
//   },
//   subcategory: String,
//   // Contact information for follow-up
//   contactPreference: {
//     type: String,
//     enum: ['email', 'phone', 'sms', 'in-app'],
//     default: 'email'
//   },
//   isContactable: {
//     type: Boolean,
//     default: true
//   },
//   // Metadata
//   submissionSource: {
//     type: String,
//     enum: ['web', 'mobile-app', 'email', 'phone', 'in-person'],
//     default: 'web'
//   },
//   deviceInfo: String,
//   ipAddress: String,
//   userAgent: String
// }, {
//   timestamps: true
// });

// // Index for better query performance
// feedbackSchema.index({ patient: 1, createdAt: -1 });
// feedbackSchema.index({ center: 1, overallRating: -1 });
// feedbackSchema.index({ therapist: 1, overallRating: -1 });
// feedbackSchema.index({ appointment: 1 });
// feedbackSchema.index({ type: 1, moderationStatus: 1 });
// feedbackSchema.index({ isPublic: 1, moderationStatus: 1 });
// feedbackSchema.index({ ticketNumber: 1 });
// feedbackSchema.index({ tags: 1 });

// // Pre-save middleware to generate ticket number
// feedbackSchema.pre('save', async function(next) {
//   if (!this.ticketNumber) {
//     const date = new Date();
//     const year = date.getFullYear();
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const day = String(date.getDate()).padStart(2, '0');
    
//     // Count feedback for today
//     const today = new Date();
//     today.setHours(0, 0, 0, 0);
//     const tomorrow = new Date(today);
//     tomorrow.setDate(tomorrow.getDate() + 1);
    
//     const count = await this.constructor.countDocuments({
//       createdAt: { $gte: today, $lt: tomorrow }
//     });
    
//     const sequence = String(count + 1).padStart(4, '0');
//     this.ticketNumber = `FB${year}${month}${day}${sequence}`;
//   }
  
//   // Set published date if approved and public
//   if (this.isModified('moderationStatus') && 
//       this.moderationStatus === 'approved' && 
//       this.isPublic && 
//       !this.publishedAt) {
//     this.publishedAt = new Date();
//   }
  
//   next();
// });

// // Virtual for helpfulness ratio
// feedbackSchema.virtual('helpfulnessRatio').get(function() {
//   const total = this.helpfulnessVotes.helpful + this.helpfulnessVotes.notHelpful;
//   if (total === 0) return 0;
//   return this.helpfulnessVotes.helpful / total;
// });

// // Virtual for average detailed rating
// feedbackSchema.virtual('averageDetailedRating').get(function() {
//   const ratings = this.ratings;
//   const values = Object.values(ratings).filter(rating => rating != null);
//   if (values.length === 0) return this.overallRating;
  
//   const sum = values.reduce((acc, rating) => acc + rating, 0);
//   return Math.round((sum / values.length) * 10) / 10;
// });

// // Method to add helpfulness vote
// feedbackSchema.methods.addHelpfulnessVote = function(userId, vote) {
//   // Remove existing vote from this user
//   this.helpfulnessVotes.voters = this.helpfulnessVotes.voters.filter(
//     voter => !voter.user.equals(userId)
//   );
  
//   // Add new vote
//   this.helpfulnessVotes.voters.push({
//     user: userId,
//     vote: vote,
//     votedAt: new Date()
//   });
  
//   // Update counts
//   const helpfulCount = this.helpfulnessVotes.voters.filter(v => v.vote === 'helpful').length;
//   const notHelpfulCount = this.helpfulnessVotes.voters.filter(v => v.vote === 'not-helpful').length;
  
//   this.helpfulnessVotes.helpful = helpfulCount;
//   this.helpfulnessVotes.notHelpful = notHelpfulCount;
  
//   return this.save();
// };

// // Method to add response
// feedbackSchema.methods.addResponse = function(message, responderId) {
//   this.response = {
//     message: message,
//     respondedBy: responderId,
//     respondedAt: new Date(),
//     isPublic: true
//   };
//   return this.save();
// };

// // Method to mark as resolved
// feedbackSchema.methods.markResolved = function(resolutionDetails, patientSatisfied = null) {
//   this.followUp.isResolved = true;
//   this.followUp.resolutionDate = new Date();
//   this.followUp.resolutionDetails = resolutionDetails;
//   if (patientSatisfied !== null) {
//     this.followUp.patientSatisfiedWithResolution = patientSatisfied;
//   }
//   return this.save();
// };

// // Static method to get feedback statistics for a center
// feedbackSchema.statics.getCenterStats = function(centerId, startDate = null, endDate = null) {
//   const matchQuery = { center: centerId, moderationStatus: 'approved', isPublic: true };
  
//   if (startDate && endDate) {
//     matchQuery.createdAt = {
//       $gte: new Date(startDate),
//       $lte: new Date(endDate)
//     };
//   }
  
//   return this.aggregate([
//     { $match: matchQuery },
//     {
//       $group: {
//         _id: null,
//         totalFeedback: { $sum: 1 },
//         averageOverallRating: { $avg: '$overallRating' },
//         averageServiceQuality: { $avg: '$ratings.serviceQuality' },
//         averageStaffBehavior: { $avg: '$ratings.staffBehavior' },
//         averageCleanliness: { $avg: '$ratings.cleanliness' },
//         averageFacilities: { $avg: '$ratings.facilities' },
//         fiveStarCount: { $sum: { $cond: [{ $eq: ['$overallRating', 5] }, 1, 0] } },
//         fourStarCount: { $sum: { $cond: [{ $eq: ['$overallRating', 4] }, 1, 0] } },
//         threeStarCount: { $sum: { $cond: [{ $eq: ['$overallRating', 3] }, 1, 0] } },
//         twoStarCount: { $sum: { $cond: [{ $eq: ['$overallRating', 2] }, 1, 0] } },
//         oneStarCount: { $sum: { $cond: [{ $eq: ['$overallRating', 1] }, 1, 0] } },
//         recommendationCount: { $sum: { $cond: ['$serviceDetails.wouldRecommend', 1, 0] } }
//       }
//     },
//     {
//       $project: {
//         totalFeedback: 1,
//         averageOverallRating: { $round: ['$averageOverallRating', 1] },
//         averageServiceQuality: { $round: ['$averageServiceQuality', 1] },
//         averageStaffBehavior: { $round: ['$averageStaffBehavior', 1] },
//         averageCleanliness: { $round: ['$averageCleanliness', 1] },
//         averageFacilities: { $round: ['$averageFacilities', 1] },
//         ratingDistribution: {
//           5: '$fiveStarCount',
//           4: '$fourStarCount',
//           3: '$threeStarCount',
//           2: '$twoStarCount',
//           1: '$oneStarCount'
//         },
//         recommendationRate: {
//           $cond: [
//             { $eq: ['$totalFeedback', 0] },
//             0,
//             { $divide: ['$recommendationCount', '$totalFeedback'] }
//           ]
//         }
//       }
//     }
//   ]);
// };

// // Static method to get recent feedback
// feedbackSchema.statics.getRecent = function(limit = 10, centerId = null) {
//   const query = { moderationStatus: 'approved', isPublic: true };
//   if (centerId) {
//     query.center = centerId;
//   }
  
//   return this.find(query)
//     .populate('patient', 'firstName lastName')
//     .populate('center', 'name')
//     .populate('therapist', 'firstName lastName')
//     .sort({ publishedAt: -1 })
//     .limit(limit)
//     .select('-response.message -moderationNotes');
// };

// // Static method to find feedback requiring attention
// feedbackSchema.statics.findRequiringAttention = function() {
//   return this.find({
//     $or: [
//       { moderationStatus: 'pending' },
//       { priority: 'urgent' },
//       { overallRating: { $lte: 2 } },
//       { 'followUp.isResolved': false, type: 'complaint' }
//     ]
//   })
//   .populate('patient', 'firstName lastName phone email')
//   .populate('center', 'name')
//   .sort({ priority: -1, createdAt: -1 });
// };

// module.exports = mongoose.model('Feedback', feedbackSchema);


const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  center: { type: mongoose.Schema.Types.ObjectId, ref: 'Center' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  comment: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Feedback', FeedbackSchema);

