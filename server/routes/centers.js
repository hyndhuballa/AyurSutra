const express = require('express');
const router = express.Router();
const { 
  authenticate, 
  authorize, 
  checkPermission 
} = require('../middleware/auth');
const { Center, User, Appointment } = require('../models');

// @desc    Get all centers
// @route   GET /api/centers
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      city, 
      state, 
      isActive = true,
      search 
    } = req.query;

    let query = {};
    
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (city) query['address.city'] = new RegExp(city, 'i');
    if (state) query['address.state'] = new RegExp(state, 'i');
    
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { 'address.city': new RegExp(search, 'i') },
        { 'address.state': new RegExp(search, 'i') }
      ];
    }

    const centers = await Center.find(query)
      .populate('manager', 'firstName lastName email phone')
      .sort({ name: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Center.countDocuments(query);

    res.json({
      success: true,
      data: {
        centers,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get centers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch centers',
      code: 'FETCH_CENTERS_ERROR'
    });
  }
});

// @desc    Get single center
// @route   GET /api/centers/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const center = await Center.findById(req.params.id)
      .populate('manager', 'firstName lastName email phone')
      .populate('therapists', 'firstName lastName email therapistInfo.specializations');

    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Get center statistics
    const stats = await Appointment.aggregate([
      { $match: { center: center._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalAppointments = await Appointment.countDocuments({ center: center._id });
    const activeTherapists = await User.countDocuments({ 
      role: 'therapist', 
      'therapistInfo.centerId': center._id,
      isActive: true 
    });

    res.json({
      success: true,
      data: {
        center,
        statistics: {
          totalAppointments,
          activeTherapists,
          appointmentsByStatus: stats
        }
      }
    });
  } catch (error) {
    console.error('Get center error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch center',
      code: 'FETCH_CENTER_ERROR'
    });
  }
});

// @desc    Create new center
// @route   POST /api/centers
// @access  Private (Admin/Govt)
router.post('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const {
      name,
      description,
      address,
      phone,
      email,
      website,
      managerId,
      services,
      operatingHours,
      facilities,
      certifications
    } = req.body;

    // Validate required fields
    if (!name || !address || !phone || !email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, address, phone, email',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Check if center with same name exists
    const existingCenter = await Center.findOne({ name: new RegExp(`^${name}$`, 'i') });
    if (existingCenter) {
      return res.status(409).json({
        success: false,
        message: 'Center with this name already exists',
        code: 'CENTER_EXISTS'
      });
    }

    // Verify manager if provided
    if (managerId) {
      const manager = await User.findById(managerId);
      if (!manager || !['admin', 'therapist'].includes(manager.role)) {
        return res.status(404).json({
          success: false,
          message: 'Invalid manager ID',
          code: 'INVALID_MANAGER'
        });
      }
    }

    // Generate center ID
    const centerCount = await Center.countDocuments();
    const centerId = `CTR${String(centerCount + 1).padStart(4, '0')}`;

    const center = new Center({
      centerId,
      name,
      description,
      address,
      phone,
      email,
      website,
      manager: managerId,
      services: services || [],
      operatingHours: operatingHours || {},
      facilities: facilities || [],
      certifications: certifications || [],
      createdBy: req.user._id
    });

    await center.save();

    // Populate for response
    await center.populate('manager', 'firstName lastName email phone');

    res.status(201).json({
      success: true,
      message: 'Center created successfully',
      data: { center }
    });
  } catch (error) {
    console.error('Create center error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create center',
      code: 'CREATE_CENTER_ERROR'
    });
  }
});

// @desc    Update center
// @route   PUT /api/centers/:id
// @access  Private (Admin/Govt/Manager)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const center = await Center.findById(req.params.id);
    
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Check permissions
    const userRole = req.user.role;
    const userId = req.user._id.toString();
    
    if (!['admin', 'govt'].includes(userRole) && center.manager?.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only admins or center managers can update centers',
        code: 'ACCESS_DENIED'
      });
    }

    const {
      name,
      description,
      address,
      phone,
      email,
      website,
      managerId,
      services,
      operatingHours,
      facilities,
      certifications,
      isActive
    } = req.body;

    // Update allowed fields
    if (name) center.name = name;
    if (description) center.description = description;
    if (address) center.address = { ...center.address, ...address };
    if (phone) center.phone = phone;
    if (email) center.email = email;
    if (website) center.website = website;
    if (managerId) center.manager = managerId;
    if (services) center.services = services;
    if (operatingHours) center.operatingHours = { ...center.operatingHours, ...operatingHours };
    if (facilities) center.facilities = facilities;
    if (certifications) center.certifications = certifications;
    if (isActive !== undefined && ['admin', 'govt'].includes(userRole)) {
      center.isActive = isActive;
    }

    center.updatedBy = req.user._id;
    center.updatedAt = new Date();

    await center.save();

    // Populate for response
    await center.populate('manager', 'firstName lastName email phone');

    res.json({
      success: true,
      message: 'Center updated successfully',
      data: { center }
    });
  } catch (error) {
    console.error('Update center error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update center',
      code: 'UPDATE_CENTER_ERROR'
    });
  }
});

// @desc    Delete center
// @route   DELETE /api/centers/:id
// @access  Private (Admin/Govt only)
router.delete('/:id', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const center = await Center.findById(req.params.id);
    
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Check if center has active appointments
    const activeAppointments = await Appointment.countDocuments({
      center: center._id,
      status: { $in: ['scheduled', 'confirmed', 'in-progress'] }
    });

    if (activeAppointments > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete center with active appointments',
        code: 'CENTER_HAS_ACTIVE_APPOINTMENTS'
      });
    }

    // Soft delete - mark as inactive instead of removing
    center.isActive = false;
    center.deletedBy = req.user._id;
    center.deletedAt = new Date();
    
    await center.save();

    res.json({
      success: true,
      message: 'Center deleted successfully',
      data: { center }
    });
  } catch (error) {
    console.error('Delete center error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete center',
      code: 'DELETE_CENTER_ERROR'
    });
  }
});

// @desc    Get center therapists
// @route   GET /api/centers/:id/therapists
// @access  Public
router.get('/:id/therapists', async (req, res) => {
  try {
    const center = await Center.findById(req.params.id);
    
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    const therapists = await User.find({
      role: 'therapist',
      'therapistInfo.centerId': center._id,
      isActive: true
    })
    .select('firstName lastName email phone therapistInfo')
    .sort({ firstName: 1 });

    res.json({
      success: true,
      data: { therapists }
    });
  } catch (error) {
    console.error('Get center therapists error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch center therapists',
      code: 'FETCH_THERAPISTS_ERROR'
    });
  }
});

// @desc    Get center services
// @route   GET /api/centers/:id/services
// @access  Public
router.get('/:id/services', async (req, res) => {
  try {
    const center = await Center.findById(req.params.id).select('services');
    
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: { services: center.services }
    });
  } catch (error) {
    console.error('Get center services error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch center services',
      code: 'FETCH_SERVICES_ERROR'
    });
  }
});

// @desc    Get center statistics
// @route   GET /api/centers/:id/stats
// @access  Private (Admin/Govt/Manager)
router.get('/:id/stats', authenticate, async (req, res) => {
  try {
    const center = await Center.findById(req.params.id);
    
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Check permissions
    const userRole = req.user.role;
    const userId = req.user._id.toString();
    
    if (!['admin', 'govt'].includes(userRole) && center.manager?.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const { startDate, endDate } = req.query;
    
    let dateQuery = {};
    if (startDate || endDate) {
      dateQuery.appointmentDate = {};
      if (startDate) dateQuery.appointmentDate.$gte = new Date(startDate);
      if (endDate) dateQuery.appointmentDate.$lte = new Date(endDate);
    }

    // Appointment statistics
    const appointmentStats = await Appointment.aggregate([
      { $match: { center: center._id, ...dateQuery } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalAppointments = await Appointment.countDocuments({ 
      center: center._id, 
      ...dateQuery 
    });

    // Service statistics
    const serviceStats = await Appointment.aggregate([
      { $match: { center: center._id, ...dateQuery } },
      {
        $group: {
          _id: '$service.type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Therapist statistics
    const therapistCount = await User.countDocuments({
      role: 'therapist',
      'therapistInfo.centerId': center._id,
      isActive: true
    });

    // Revenue statistics (if pricing info available)
    const revenueStats = await Appointment.aggregate([
      { 
        $match: { 
          center: center._id, 
          status: 'completed',
          ...dateQuery 
        } 
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$service.price' },
          averagePrice: { $avg: '$service.price' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalAppointments,
        therapistCount,
        appointmentsByStatus: appointmentStats,
        serviceBreakdown: serviceStats,
        revenue: revenueStats[0] || { totalRevenue: 0, averagePrice: 0 }
      }
    });
  } catch (error) {
    console.error('Get center stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch center statistics',
      code: 'FETCH_CENTER_STATS_ERROR'
    });
  }
});

module.exports = router;