const express = require('express');
const router = express.Router();
const { 
  authenticate, 
  authorize, 
  checkPermission,
  authRateLimit 
} = require('../middleware/auth');
const { User, Appointment, Center } = require('../models');
const validator = require('validator');

// @desc    Get all users (Admin/Govt only)
// @route   GET /api/users
// @access  Private (Admin/Govt)
router.get('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      role, 
      isActive = true,
      search,
      centerId 
    } = req.query;

    let query = {};
    
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (centerId && role === 'therapist') {
      query['therapistInfo.centerId'] = centerId;
    }
    
    if (search) {
      query.$or = [
        { firstName: new RegExp(search, 'i') },
        { lastName: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const users = await User.find(query)
      .select('-password -loginAttempts -lockUntil')
      .populate('therapistInfo.centerId', 'name address')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      code: 'FETCH_USERS_ERROR'
    });
  }
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin/Govt/Self)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const requestedUserId = req.params.id;
    const currentUserId = req.user._id.toString();
    const currentUserRole = req.user.role;

    // Check permissions - users can view their own profile, admins can view all
    if (!['admin', 'govt'].includes(currentUserRole) && requestedUserId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const user = await User.findById(requestedUserId)
      .select('-password -loginAttempts -lockUntil')
      .populate('therapistInfo.centerId', 'name address phone')
      .populate('therapistInfo.certifications');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Get user statistics
    let statistics = {};
    
    if (user.role === 'patient') {
      const appointmentStats = await Appointment.aggregate([
        { $match: { patient: user._id } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);
      
      statistics.totalAppointments = await Appointment.countDocuments({ patient: user._id });
      statistics.appointmentsByStatus = appointmentStats;
    } else if (user.role === 'therapist') {
      const appointmentStats = await Appointment.aggregate([
        { $match: { therapist: user._id } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);
      
      statistics.totalAppointments = await Appointment.countDocuments({ therapist: user._id });
      statistics.appointmentsByStatus = appointmentStats;
      statistics.completedTreatments = await Appointment.countDocuments({ 
        therapist: user._id, 
        status: 'completed' 
      });
    }

    res.json({
      success: true,
      data: {
        user,
        statistics
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      code: 'FETCH_USER_ERROR'
    });
  }
});

// @desc    Create new user (Admin/Govt only)
// @route   POST /api/users
// @access  Private (Admin/Govt)
router.post('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      role = 'patient',
      dateOfBirth,
      gender,
      address,
      therapistInfo,
      adminInfo
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: firstName, lastName, email, password',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Validate email format
    if (!validator.isEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
        code: 'INVALID_EMAIL'
      });
    }

    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
        code: 'WEAK_PASSWORD'
      });
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists',
        code: 'USER_EXISTS'
      });
    }

    // Validate therapist info if role is therapist
    if (role === 'therapist' && therapistInfo) {
      if (therapistInfo.centerId) {
        const center = await Center.findById(therapistInfo.centerId);
        if (!center) {
          return res.status(404).json({
            success: false,
            message: 'Invalid center ID',
            code: 'INVALID_CENTER'
          });
        }
      }
    }

    // Create user object
    const userData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      phone,
      dateOfBirth,
      gender,
      address,
      createdBy: req.user._id
    };

    // Add role-specific information
    if (role === 'therapist' && therapistInfo) {
      userData.therapistInfo = therapistInfo;
    }

    if ((role === 'admin' || role === 'govt') && adminInfo) {
      userData.adminInfo = adminInfo;
    }

    // Create new user
    const user = new User(userData);
    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Create user error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
        code: 'VALIDATION_ERROR'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      code: 'CREATE_USER_ERROR'
    });
  }
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin/Govt/Self)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id.toString();
    const currentUserRole = req.user.role;

    // Check permissions
    if (!['admin', 'govt'].includes(currentUserRole) && targetUserId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const {
      firstName,
      lastName,
      phone,
      dateOfBirth,
      gender,
      address,
      therapistInfo,
      adminInfo,
      isActive
    } = req.body;

    // Update allowed fields
    if (firstName) user.firstName = firstName.trim();
    if (lastName) user.lastName = lastName.trim();
    if (phone) user.phone = phone;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;
    if (address) user.address = { ...user.address, ...address };

    // Role-specific updates
    if (user.role === 'therapist' && therapistInfo) {
      user.therapistInfo = { ...user.therapistInfo, ...therapistInfo };
    }

    if (['admin', 'govt'].includes(user.role) && adminInfo) {
      user.adminInfo = { ...user.adminInfo, ...adminInfo };
    }

    // Only admins can change active status
    if (isActive !== undefined && ['admin', 'govt'].includes(currentUserRole)) {
      user.isActive = isActive;
    }

    user.updatedBy = req.user._id;
    user.updatedAt = new Date();

    await user.save();

    // Remove sensitive information from response
    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.loginAttempts;
    delete userResponse.lockUntil;

    res.json({
      success: true,
      message: 'User updated successfully',
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Update user error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
        code: 'VALIDATION_ERROR'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      code: 'UPDATE_USER_ERROR'
    });
  }
});

// @desc    Delete user (Admin/Govt only)
// @route   DELETE /api/users/:id
// @access  Private (Admin/Govt)
router.delete('/:id', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Check if user has active appointments
    const activeAppointments = await Appointment.countDocuments({
      $or: [
        { patient: user._id },
        { therapist: user._id }
      ],
      status: { $in: ['scheduled', 'confirmed', 'in-progress'] }
    });

    if (activeAppointments > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete user with active appointments',
        code: 'USER_HAS_ACTIVE_APPOINTMENTS'
      });
    }

    // Soft delete - mark as inactive
    user.isActive = false;
    user.deletedBy = req.user._id;
    user.deletedAt = new Date();
    
    await user.save();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      code: 'DELETE_USER_ERROR'
    });
  }
});

// @desc    Get user appointments
// @route   GET /api/users/:id/appointments
// @access  Private (Admin/Govt/Self)
router.get('/:id/appointments', authenticate, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id.toString();
    const currentUserRole = req.user.role;

    // Check permissions
    if (!['admin', 'govt'].includes(currentUserRole) && targetUserId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    
    let query = {};
    
    if (user.role === 'patient') {
      query.patient = user._id;
    } else if (user.role === 'therapist') {
      query.therapist = user._id;
    } else {
      return res.status(400).json({
        success: false,
        message: 'User role does not have appointments',
        code: 'INVALID_USER_ROLE'
      });
    }

    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate('patient', 'firstName lastName email phone')
      .populate('therapist', 'firstName lastName email')
      .populate('center', 'name address phone')
      .sort({ appointmentDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments(query);

    res.json({
      success: true,
      data: {
        appointments,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get user appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user appointments',
      code: 'FETCH_USER_APPOINTMENTS_ERROR'
    });
  }
});

// @desc    Get therapists by center
// @route   GET /api/users/therapists/center/:centerId
// @access  Public
router.get('/therapists/center/:centerId', async (req, res) => {
  try {
    const { centerId } = req.params;
    
    const center = await Center.findById(centerId);
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    const therapists = await User.find({
      role: 'therapist',
      'therapistInfo.centerId': centerId,
      isActive: true
    })
    .select('firstName lastName email phone therapistInfo')
    .sort({ firstName: 1 });

    res.json({
      success: true,
      data: { therapists }
    });
  } catch (error) {
    console.error('Get therapists by center error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch therapists',
      code: 'FETCH_THERAPISTS_ERROR'
    });
  }
});

// @desc    Get user statistics
// @route   GET /api/users/stats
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

    // User statistics by role
    const usersByRole = await User.aggregate([
      { $match: { isActive: true, ...dateQuery } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalUsers = await User.countDocuments({ isActive: true, ...dateQuery });
    const totalInactiveUsers = await User.countDocuments({ isActive: false, ...dateQuery });

    // New registrations over time
    const registrationTrend = await User.aggregate([
      { $match: { ...dateQuery } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalInactiveUsers,
        usersByRole,
        registrationTrend
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics',
      code: 'FETCH_USER_STATS_ERROR'
    });
  }
});

module.exports = router;