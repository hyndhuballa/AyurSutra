const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getCenterReports,
  getTherapyAnalytics,
  getComplianceChecks,
  exportData,
  updateCenterVerification
} = require('../controllers/adminController');
const { authenticate, authorize, checkPermission } = require('../middleware/auth');

// Apply authentication and admin authorization to all routes
router.use(authenticate);
router.use(authorize('admin', 'govt'));

// @desc    Get dashboard overview statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private (Admin/Govt only)
router.get('/dashboard/stats', getDashboardStats);

// @desc    Get center reports with analytics
// @route   GET /api/admin/centers/reports
// @access  Private (Admin/Govt only)
router.get('/centers/reports', getCenterReports);

// @desc    Get therapy adoption analytics
// @route   GET /api/admin/analytics/therapy
// @access  Private (Admin/Govt only)
router.get('/analytics/therapy', getTherapyAnalytics);

// @desc    Get compliance checks
// @route   GET /api/admin/compliance/checks
// @access  Private (Admin/Govt only)
router.get('/compliance/checks', getComplianceChecks);

// @desc    Export data (CSV/JSON/PDF)
// @route   GET /api/admin/export
// @access  Private (Admin/Govt only)
router.get('/export', exportData);

// @desc    Update center verification status
// @route   PUT /api/admin/centers/:centerId/verification
// @access  Private (Admin only)
router.put('/centers/:centerId/verification', 
  authorize('admin'), 
  checkPermission('centers', 'update'), 
  updateCenterVerification
);

// @desc    Get all users with filters and pagination
// @route   GET /api/admin/users
// @access  Private (Admin/Govt only)
router.get('/users', async (req, res) => {
  try {
    const User = require('../models/User');
    const { 
      page = 1, 
      limit = 10, 
      role, 
      search, 
      isActive, 
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    // Build query
    let query = {};
    
    if (role && role !== 'all') {
      query.role = role;
    }
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Get users with pagination
    const users = await User.find(query)
      .select('-password -loginAttempts -lockUntil')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Get total count
    const totalUsers = await User.countDocuments(query);

    // Get user statistics by role
    const userStats = await User.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          activeCount: { $sum: { $cond: ['$isActive', 1, 0] } }
        }
      }
    ]);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalUsers / limit),
          totalItems: totalUsers,
          itemsPerPage: parseInt(limit)
        },
        statistics: userStats
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving users',
      code: 'GET_USERS_ERROR'
    });
  }
});

// @desc    Update user status (activate/deactivate)
// @route   PUT /api/admin/users/:userId/status
// @access  Private (Admin only)
router.put('/users/:userId/status', 
  authorize('admin'),
  checkPermission('users', 'update'),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { isActive } = req.body;

      if (typeof isActive !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isActive must be a boolean value',
          code: 'INVALID_STATUS'
        });
      }

      const { User } = require("../models");
      const user = await User.findByIdAndUpdate(
        userId,
        { isActive },
        { new: true }
      ).select('-password -loginAttempts -lockUntil');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      res.json({
        success: true,
        message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
        data: { user }
      });

    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating user status',
        code: 'UPDATE_USER_STATUS_ERROR'
      });
    }
  }
);

// @desc    Get system health and metrics
// @route   GET /api/admin/system/health
// @access  Private (Admin only)
router.get('/system/health', authorize('admin'), async (req, res) => {
  try {
    const mongoose = require('mongoose');
    
    // Database connection status
    const dbStatus = mongoose.connection.readyState;
    const dbStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    // Memory usage
    const memoryUsage = process.memoryUsage();
    
    // Uptime
    const uptime = process.uptime();

    // Database statistics
    const { User } = require("../models");
    const { Center} = require("../models");
    const { Appointment } = require("../models");
   
    
    const [totalUsers, totalCenters, totalAppointments] = await Promise.all([
      User.countDocuments(),
      Center.countDocuments(),
      Appointment.countDocuments()
    ]);

    res.json({
      success: true,
      message: 'System health retrieved successfully',
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: {
          status: dbStates[dbStatus] || 'unknown',
          collections: {
            users: totalUsers,
            centers: totalCenters,
            appointments: totalAppointments
          }
        },
        server: {
          uptime: Math.floor(uptime),
          memoryUsage: {
            rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
            heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
            heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
            external: Math.round(memoryUsage.external / 1024 / 1024) // MB
          },
          nodeVersion: process.version,
          platform: process.platform,
          arch: process.arch
        }
      }
    });

  } catch (error) {
    console.error('System health error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving system health',
      code: 'SYSTEM_HEALTH_ERROR',
      data: {
        status: 'unhealthy',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// @desc    Get recent activities/audit log
// @route   GET /api/admin/activities
// @access  Private (Admin/Govt only)
router.get('/activities', async (req, res) => {
  try {
    const { page = 1, limit = 50, type, userId } = req.query;
    
    // This would typically come from an audit log collection
    // For now, we'll return recent appointments and user registrations
    const { Appointment } = require("../models");
    const { User } = require("../models");
    
    let activities = [];
    
    // Recent appointments
    const recentAppointments = await Appointment.find({})
      .populate('patient', 'firstName lastName')
      .populate('therapist', 'firstName lastName')
      .populate('center', 'name')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    
    activities = activities.concat(
      recentAppointments.map(apt => ({
        type: 'appointment_created',
        timestamp: apt.createdAt,
        user: apt.patient,
        details: `Appointment scheduled with ${apt.therapist?.firstName} ${apt.therapist?.lastName} at ${apt.center?.name}`,
        metadata: {
          appointmentId: apt.appointmentId,
          status: apt.status
        }
      }))
    );
    
    // Recent user registrations
    const recentUsers = await User.find({})
      .sort({ createdAt: -1 })
      .limit(20)
      .select('firstName lastName email role createdAt')
      .lean();
    
    activities = activities.concat(
      recentUsers.map(user => ({
        type: 'user_registered',
        timestamp: user.createdAt,
        user: { firstName: user.firstName, lastName: user.lastName },
        details: `New ${user.role} registered: ${user.email}`,
        metadata: {
          role: user.role
        }
      }))
    );
    
    // Sort by timestamp
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedActivities = activities.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      message: 'Recent activities retrieved successfully',
      data: {
        activities: paginatedActivities,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(activities.length / limit),
          totalItems: activities.length,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving activities',
      code: 'GET_ACTIVITIES_ERROR'
    });
  }
});

module.exports = router;
