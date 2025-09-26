const express = require('express');
const router = express.Router();
const { 
  authenticate, 
  authorize, 
  checkOwnership,
  checkPermission 
} = require('../middleware/auth');
const { Appointment, User, Center, Notification } = require('../models');
const socketService = require('../services/socketService');

// @desc    Get all appointments (Admin/Govt only)
// @route   GET /api/appointments
// @access  Private (Admin/Govt)
router.get('/', authenticate, authorize('admin', 'govt'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      centerId, 
      therapistId, 
      patientId,
      startDate,
      endDate 
    } = req.query;

    const query = {};
    
    if (status) query.status = status;
    if (centerId) query.center = centerId;
    if (therapistId) query.therapist = therapistId;
    if (patientId) query.patient = patientId;
    
    if (startDate || endDate) {
      query.appointmentDate = {};
      if (startDate) query.appointmentDate.$gte = new Date(startDate);
      if (endDate) query.appointmentDate.$lte = new Date(endDate);
    }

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
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      code: 'FETCH_APPOINTMENTS_ERROR'
    });
  }
});

// @desc    Get user's appointments
// @route   GET /api/appointments/my
// @access  Private
router.get('/my', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;

    let query = {};
    
    // Set query based on user role
    if (userRole === 'patient') {
      query.patient = userId;
    } else if (userRole === 'therapist') {
      query.therapist = userId;
    } else if (userRole === 'admin' || userRole === 'govt') {
      // Admins can see all appointments
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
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
    console.error('Get my appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      code: 'FETCH_MY_APPOINTMENTS_ERROR'
    });
  }
});

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'firstName lastName email phone dateOfBirth')
      .populate('therapist', 'firstName lastName email phone therapistInfo')
      .populate('center', 'name address phone email');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'APPOINTMENT_NOT_FOUND'
      });
    }

    // Check access permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    if (userRole === 'patient' && appointment.patient._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }
    
    if (userRole === 'therapist' && appointment.therapist._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    res.json({
      success: true,
      data: { appointment }
    });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment',
      code: 'FETCH_APPOINTMENT_ERROR'
    });
  }
});

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private (Patient/Admin)
router.post('/', authenticate, authorize('patient', 'admin', 'govt'), async (req, res) => {
  try {
    const {
      centerId,
      therapistId,
      serviceType,
      appointmentDate,
      appointmentTime,
      notes,
      patientId // Only for admin creating on behalf of patient
    } = req.body;

    // Validate required fields
    if (!centerId || !serviceType || !appointmentDate || !appointmentTime) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Determine patient ID
    let finalPatientId = req.user.role === 'patient' ? req.user._id : patientId;
    
    if (!finalPatientId) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID is required',
        code: 'PATIENT_ID_REQUIRED'
      });
    }

    // Verify center exists
    const center = await Center.findById(centerId);
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Verify therapist if provided
    let therapist = null;
    if (therapistId) {
      therapist = await User.findById(therapistId);
      if (!therapist || therapist.role !== 'therapist') {
        return res.status(404).json({
          success: false,
          message: 'Therapist not found',
          code: 'THERAPIST_NOT_FOUND'
        });
      }
    }

    // Generate appointment ID
    const appointmentCount = await Appointment.countDocuments();
    const appointmentId = `APT${String(appointmentCount + 1).padStart(6, '0')}`;

    // Create appointment
    const appointment = new Appointment({
      appointmentId,
      patient: finalPatientId,
      therapist: therapistId,
      center: centerId,
      service: {
        name: serviceType,
        type: serviceType
      },
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      status: 'scheduled',
      notes,
      createdBy: req.user._id
    });

    await appointment.save();

    // Populate the appointment for response
    await appointment.populate([
      { path: 'patient', select: 'firstName lastName email phone' },
      { path: 'therapist', select: 'firstName lastName email' },
      { path: 'center', select: 'name address phone' }
    ]);

    // Send real-time notification to therapist if assigned
    if (therapistId) {
      const notification = new Notification({
        recipient: therapistId,
        title: 'New Appointment Scheduled',
        message: `New appointment scheduled with ${appointment.patient.firstName} ${appointment.patient.lastName} on ${appointmentDate} at ${appointmentTime}`,
        type: 'appointment_scheduled',
        priority: 'normal',
        category: 'appointment',
        data: {
          appointmentId: appointment._id,
          centerId: centerId
        }
      });
      
      await notification.save();
      
      if (socketService.isUserConnected(therapistId)) {
        await socketService.sendNotification(therapistId, notification);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      data: { appointment }
    });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create appointment',
      code: 'CREATE_APPOINTMENT_ERROR'
    });
  }
});

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
router.put('/:id', authenticate, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'APPOINTMENT_NOT_FOUND'
      });
    }

    // Check permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    if (userRole === 'patient' && appointment.patient.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }
    
    if (userRole === 'therapist' && appointment.therapist.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const {
      appointmentDate,
      appointmentTime,
      status,
      notes,
      therapistNotes,
      treatmentPlan
    } = req.body;

    // Update allowed fields
    if (appointmentDate) appointment.appointmentDate = new Date(appointmentDate);
    if (appointmentTime) appointment.appointmentTime = appointmentTime;
    if (status) appointment.status = status;
    if (notes) appointment.notes = notes;
    if (therapistNotes && userRole === 'therapist') appointment.therapistNotes = therapistNotes;
    if (treatmentPlan && userRole === 'therapist') appointment.treatmentPlan = treatmentPlan;

    appointment.updatedBy = req.user._id;
    appointment.updatedAt = new Date();

    await appointment.save();

    // Populate for response
    await appointment.populate([
      { path: 'patient', select: 'firstName lastName email phone' },
      { path: 'therapist', select: 'firstName lastName email' },
      { path: 'center', select: 'name address phone' }
    ]);

    // Send real-time update
    socketService.emitToAppointment(appointment.appointmentId, 'appointment_updated', {
      appointmentId: appointment._id,
      status: appointment.status,
      updatedBy: {
        id: req.user._id,
        name: req.user.fullName,
        role: req.user.role
      },
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Appointment updated successfully',
      data: { appointment }
    });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment',
      code: 'UPDATE_APPOINTMENT_ERROR'
    });
  }
});

// @desc    Cancel appointment
// @route   DELETE /api/appointments/:id
// @access  Private
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'APPOINTMENT_NOT_FOUND'
      });
    }

    // Check permissions
    const userId = req.user._id.toString();
    const userRole = req.user.role;
    
    if (userRole === 'patient' && appointment.patient.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    // Update status to cancelled instead of deleting
    appointment.status = 'cancelled';
    appointment.cancelledBy = req.user._id;
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = req.body.reason || 'Cancelled by user';

    await appointment.save();

    // Send cancellation notifications
    const notifications = [];
    
    if (appointment.therapist && appointment.therapist.toString() !== userId) {
      notifications.push({
        recipient: appointment.therapist,
        title: 'Appointment Cancelled',
        message: `Appointment on ${appointment.appointmentDate.toDateString()} at ${appointment.appointmentTime} has been cancelled`,
        type: 'appointment_cancelled',
        priority: 'high',
        category: 'appointment',
        data: { appointmentId: appointment._id }
      });
    }
    
    if (appointment.patient.toString() !== userId) {
      notifications.push({
        recipient: appointment.patient,
        title: 'Appointment Cancelled',
        message: `Your appointment on ${appointment.appointmentDate.toDateString()} at ${appointment.appointmentTime} has been cancelled`,
        type: 'appointment_cancelled',
        priority: 'high',
        category: 'appointment',
        data: { appointmentId: appointment._id }
      });
    }

    // Save and send notifications
    for (const notifData of notifications) {
      const notification = new Notification(notifData);
      await notification.save();
      
      if (socketService.isUserConnected(notifData.recipient.toString())) {
        await socketService.sendNotification(notifData.recipient.toString(), notification);
      }
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: { appointment }
    });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel appointment',
      code: 'CANCEL_APPOINTMENT_ERROR'
    });
  }
});

// @desc    Get appointment statistics
// @route   GET /api/appointments/stats
// @access  Private (Admin/Therapist)
router.get('/stats', authenticate, authorize('admin', 'govt', 'therapist'), async (req, res) => {
  try {
    const { startDate, endDate, centerId } = req.query;
    
    let matchQuery = {};
    
    if (startDate || endDate) {
      matchQuery.appointmentDate = {};
      if (startDate) matchQuery.appointmentDate.$gte = new Date(startDate);
      if (endDate) matchQuery.appointmentDate.$lte = new Date(endDate);
    }
    
    if (centerId) matchQuery.center = centerId;
    
    // If therapist, only show their appointments
    if (req.user.role === 'therapist') {
      matchQuery.therapist = req.user._id;
    }

    const stats = await Appointment.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalAppointments = await Appointment.countDocuments(matchQuery);
    
    const serviceStats = await Appointment.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$service.type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalAppointments,
        statusBreakdown: stats,
        serviceBreakdown: serviceStats
      }
    });
  } catch (error) {
    console.error('Get appointment stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment statistics',
      code: 'FETCH_STATS_ERROR'
    });
  }
});

module.exports = router;