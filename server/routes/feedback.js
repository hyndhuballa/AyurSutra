const express = require('express');
const router = express.Router();
const { 
  authenticate, 
  authorize 
} = require('../middleware/auth');
const { Feedback, Appointment, User, Center } = require('../models');

// @desc    Get all feedback (Admin/Govt only)
// @route   GET /api/feedback
// @access  Private (Admin/Govt)
router.get('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      rating,
      centerId,
      therapistId,
      appointmentId,
      startDate,
      endDate 
    } = req.query;

    let query = {};
    
    if (rating) query.rating = rating;
    if (centerId) query.center = centerId;
    if (therapistId) query.therapist = therapistId;
    if (appointmentId) query.appointment = appointmentId;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const feedback = await Feedback.find(query)
      .populate('patient', 'firstName lastName email')
      .populate('therapist', 'firstName lastName email')
      .populate('center', 'name address')
      .populate('appointment', 'appointmentId appointmentDate service')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments(query);

    res.json({
      success: true,
      data: {
        feedback,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback',
      code: 'FETCH_FEEDBACK_ERROR'
    });
  }
});

// @desc    Get user's feedback
// @route   GET /api/feedback/my
// @access  Private
router.get('/my', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;

    let query = {};
    
    if (userRole === 'patient') {
      query.patient = userId;
    } else if (userRole === 'therapist') {
      query.therapist = userId;
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const feedback = await Feedback.find(query)
      .populate('patient', 'firstName lastName email')
      .populate('therapist', 'firstName lastName email')
      .populate('center', 'name address')
      .populate('appointment', 'appointmentId appointmentDate service')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments(query);

    res.json({
      success: true,
      data: {
        feedback,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get my feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback',
      code: 'FETCH_MY_FEEDBACK_ERROR'
    });
  }
});

// @desc    Get single feedback
// @route   GET /api/feedback/:id
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('patient', 'firstName lastName email')
      .populate('therapist', 'firstName lastName email')
      .populate('center', 'name address')
      .populate('appointment', 'appointmentId appointmentDate service');

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
        code: 'FEEDBACK_NOT_FOUND'
      });
    }

    // Check access permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    const hasAccess = 
      ['admin', 'govt'].includes(userRole) ||
      (userRole === 'patient' && feedback.patient._id.toString() === userId) ||
      (userRole === 'therapist' && feedback.therapist._id.toString() === userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    res.json({
      success: true,
      data: { feedback }
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback',
      code: 'FETCH_FEEDBACK_ERROR'
    });
  }
});

// @desc    Create feedback
// @route   POST /api/feedback
// @access  Private (Patient only)
router.post('/', authenticate, authorize('patient'), async (req, res) => {
  try {
    const {
      appointmentId,
      rating,
      comment,
      categories,
      wouldRecommend,
      suggestions
    } = req.body;

    // Validate required fields
    if (!appointmentId || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Please provide appointment ID and rating',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Validate rating range
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
        code: 'INVALID_RATING'
      });
    }

    // Verify appointment exists and belongs to user
    const appointment = await Appointment.findById(appointmentId)
      .populate('therapist', 'firstName lastName')
      .populate('center', 'name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'APPOINTMENT_NOT_FOUND'
      });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only provide feedback for your own appointments',
        code: 'ACCESS_DENIED'
      });
    }

    // Check if appointment is completed
    if (appointment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Feedback can only be provided for completed appointments',
        code: 'APPOINTMENT_NOT_COMPLETED'
      });
    }

    // Check if feedback already exists for this appointment
    const existingFeedback = await Feedback.findOne({ appointment: appointmentId });
    if (existingFeedback) {
      return res.status(409).json({
        success: false,
        message: 'Feedback already exists for this appointment',
        code: 'FEEDBACK_EXISTS'
      });
    }

    // Create feedback
    const feedback = new Feedback({
      patient: req.user._id,
      therapist: appointment.therapist._id,
      center: appointment.center._id,
      appointment: appointmentId,
      rating,
      comment,
      categories: categories || {},
      wouldRecommend,
      suggestions
    });

    await feedback.save();

    // Populate for response
    await feedback.populate([
      { path: 'patient', select: 'firstName lastName email' },
      { path: 'therapist', select: 'firstName lastName email' },
      { path: 'center', select: 'name address' },
      { path: 'appointment', select: 'appointmentId appointmentDate service' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      data: { feedback }
    });
  } catch (error) {
    console.error('Create feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create feedback',
      code: 'CREATE_FEEDBACK_ERROR'
    });
  }
});

// @desc    Update feedback
// @route   PUT /api/feedback/:id
// @access  Private (Patient/Admin)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
        code: 'FEEDBACK_NOT_FOUND'
      });
    }

    // Check permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    const canUpdate = 
      ['admin', 'govt'].includes(userRole) ||
      (userRole === 'patient' && feedback.patient.toString() === userId);

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const {
      rating,
      comment,
      categories,
      wouldRecommend,
      suggestions
    } = req.body;

    // Update allowed fields
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be between 1 and 5',
          code: 'INVALID_RATING'
        });
      }
      feedback.rating = rating;
    }
    
    if (comment !== undefined) feedback.comment = comment;
    if (categories) feedback.categories = { ...feedback.categories, ...categories };
    if (wouldRecommend !== undefined) feedback.wouldRecommend = wouldRecommend;
    if (suggestions !== undefined) feedback.suggestions = suggestions;

    feedback.updatedAt = new Date();

    await feedback.save();

    // Populate for response
    await feedback.populate([
      { path: 'patient', select: 'firstName lastName email' },
      { path: 'therapist', select: 'firstName lastName email' },
      { path: 'center', select: 'name address' },
      { path: 'appointment', select: 'appointmentId appointmentDate service' }
    ]);

    res.json({
      success: true,
      message: 'Feedback updated successfully',
      data: { feedback }
    });
  } catch (error) {
    console.error('Update feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update feedback',
      code: 'UPDATE_FEEDBACK_ERROR'
    });
  }
});

// @desc    Delete feedback
// @route   DELETE /api/feedback/:id
// @access  Private (Patient/Admin)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
        code: 'FEEDBACK_NOT_FOUND'
      });
    }

    // Check permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    const canDelete = 
      ['admin', 'govt'].includes(userRole) ||
      (userRole === 'patient' && feedback.patient.toString() === userId);

    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    await Feedback.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Feedback deleted successfully'
    });
  } catch (error) {
    console.error('Delete feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete feedback',
      code: 'DELETE_FEEDBACK_ERROR'
    });
  }
});

// @desc    Get feedback statistics
// @route   GET /api/feedback/stats
// @access  Private (Admin/Therapist)
router.get('/stats', authenticate, authorize('admin', 'govt', 'therapist'), async (req, res) => {
  try {
    const { startDate, endDate, centerId, therapistId } = req.query;
    
    let matchQuery = {};
    
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }
    
    if (centerId) matchQuery.center = centerId;
    if (therapistId) matchQuery.therapist = therapistId;
    
    // If therapist, only show their feedback
    if (req.user.role === 'therapist') {
      matchQuery.therapist = req.user._id;
    }

    // Average rating
    const avgRating = await Feedback.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalFeedback: { $sum: 1 }
        }
      }
    ]);

    // Rating distribution
    const ratingDistribution = await Feedback.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Recommendation statistics
    const recommendationStats = await Feedback.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$wouldRecommend',
          count: { $sum: 1 }
        }
      }
    ]);

    // Top rated therapists
    const topTherapists = await Feedback.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$therapist',
          averageRating: { $avg: '$rating' },
          totalFeedback: { $sum: 1 }
        }
      },
      { $match: { totalFeedback: { $gte: 3 } } }, // At least 3 reviews
      { $sort: { averageRating: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'therapist'
        }
      },
      { $unwind: '$therapist' },
      {
        $project: {
          therapistName: { $concat: ['$therapist.firstName', ' ', '$therapist.lastName'] },
          averageRating: 1,
          totalFeedback: 1
        }
      }
    ]);

    // Top rated centers
    const topCenters = await Feedback.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$center',
          averageRating: { $avg: '$rating' },
          totalFeedback: { $sum: 1 }
        }
      },
      { $match: { totalFeedback: { $gte: 5 } } }, // At least 5 reviews
      { $sort: { averageRating: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'centers',
          localField: '_id',
          foreignField: '_id',
          as: 'center'
        }
      },
      { $unwind: '$center' },
      {
        $project: {
          centerName: '$center.name',
          averageRating: 1,
          totalFeedback: 1
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: avgRating[0] || { averageRating: 0, totalFeedback: 0 },
        ratingDistribution,
        recommendationStats,
        topTherapists,
        topCenters
      }
    });
  } catch (error) {
    console.error('Get feedback stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback statistics',
      code: 'FETCH_FEEDBACK_STATS_ERROR'
    });
  }
});

// @desc    Get center feedback
// @route   GET /api/feedback/center/:centerId
// @access  Public
router.get('/center/:centerId', async (req, res) => {
  try {
    const { centerId } = req.params;
    const { page = 1, limit = 10, minRating } = req.query;

    let query = { center: centerId };
    if (minRating) query.rating = { $gte: parseInt(minRating) };

    const feedback = await Feedback.find(query)
      .populate('patient', 'firstName lastName')
      .populate('therapist', 'firstName lastName')
      .populate('appointment', 'service appointmentDate')
      .select('-patient.email -therapist.email') // Hide email addresses
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments(query);

    // Get average rating for the center
    const avgRating = await Feedback.aggregate([
      { $match: { center: centerId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalFeedback: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        feedback,
        statistics: avgRating[0] || { averageRating: 0, totalFeedback: 0 },
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get center feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch center feedback',
      code: 'FETCH_CENTER_FEEDBACK_ERROR'
    });
  }
});

// @desc    Get therapist feedback
// @route   GET /api/feedback/therapist/:therapistId
// @access  Public
router.get('/therapist/:therapistId', async (req, res) => {
  try {
    const { therapistId } = req.params;
    const { page = 1, limit = 10, minRating } = req.query;

    let query = { therapist: therapistId };
    if (minRating) query.rating = { $gte: parseInt(minRating) };

    const feedback = await Feedback.find(query)
      .populate('patient', 'firstName lastName')
      .populate('center', 'name')
      .populate('appointment', 'service appointmentDate')
      .select('-patient.email') // Hide email addresses
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments(query);

    // Get average rating for the therapist
    const avgRating = await Feedback.aggregate([
      { $match: { therapist: therapistId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalFeedback: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        feedback,
        statistics: avgRating[0] || { averageRating: 0, totalFeedback: 0 },
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get therapist feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch therapist feedback',
      code: 'FETCH_THERAPIST_FEEDBACK_ERROR'
    });
  }
});

module.exports = router;