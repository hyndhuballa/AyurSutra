const { User } = require("../models");
const { Center } = require("../models");
const { Appointment } = require("../models");
const { TherapyNote } = require("../models");
const { Feedback } = require("../models");
const { Notification } = require("../models");


// Get dashboard overview statistics
const getDashboardStats = async (req, res) => {
  try {
    // Get date range from query params (default to last 30 days)
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Parallel queries for better performance
    const [
      totalUsers,
      totalCenters,
      totalAppointments,
      totalRevenue,
      activePatients,
      activeTherapists,
      verifiedCenters,
      pendingApprovals,
      recentFeedback,
      complianceIssues
    ] = await Promise.all([
      // Total users
      User.countDocuments({ isActive: true }),
      
      // Total centers
      Center.countDocuments({ isActive: true }),
      
      // Total appointments in date range
      Appointment.countDocuments({
        appointmentDate: { $gte: start, $lte: end }
      }),
      
      // Total revenue in date range
      Appointment.aggregate([
        {
          $match: {
            appointmentDate: { $gte: start, $lte: end },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$payment.amount' }
          }
        }
      ]),
      
      // Active patients (with appointments in last 30 days)
      Appointment.distinct('patient', {
        appointmentDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }),
      
      // Active therapists
      User.countDocuments({ role: 'therapist', isActive: true }),
      
      // Verified centers
      Center.countDocuments({ isVerified: true, isActive: true }),
      
      // Pending center approvals
      Center.countDocuments({ isVerified: false, isActive: true }),
      
      // Recent feedback requiring attention
      Feedback.countDocuments({
        $or: [
          { moderationStatus: 'pending' },
          { overallRating: { $lte: 2 } },
          { priority: 'urgent' }
        ]
      }),
      
      // Compliance issues
      Center.countDocuments({
        'complianceStatus.overallStatus': { $in: ['non-compliant', 'under-review'] }
      })
    ]);

    // User distribution by role
    const userDistribution = await User.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Appointments by status
    const appointmentsByStatus = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Monthly appointments trend (last 12 months)
    const monthlyTrend = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$appointmentDate' },
            month: { $month: '$appointmentDate' }
          },
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$payment.status', 'completed'] },
                '$payment.amount',
                0
              ]
            }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Popular therapy types
    const popularTherapies = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: start, $lte: end },
          status: { $in: ['completed', 'in-progress'] }
        }
      },
      {
        $group: {
          _id: '$service.category',
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$payment.status', 'completed'] },
                '$payment.amount',
                0
              ]
            }
          }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.json({
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: {
        overview: {
          totalUsers,
          totalCenters,
          totalAppointments,
          totalRevenue: totalRevenue[0]?.totalRevenue || 0,
          activePatients: activePatients.length,
          activeTherapists,
          verifiedCenters,
          pendingApprovals,
          recentFeedback,
          complianceIssues
        },
        distributions: {
          userDistribution,
          appointmentsByStatus
        },
        trends: {
          monthlyTrend,
          popularTherapies
        },
        dateRange: { start, end }
      }
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving dashboard statistics',
      code: 'DASHBOARD_STATS_ERROR'
    });
  }
};

// Get center reports with detailed analytics
const getCenterReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = 'name', sortOrder = 'asc', search, status, state } = req.query;
    
    // Build query
    let query = { isActive: true };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { registrationNumber: { $regex: search, $options: 'i' } },
        { 'contactInfo.email': { $regex: search, $options: 'i' } }
      ];
    }
    
    if (status) {
      query['complianceStatus.overallStatus'] = status;
    }
    
    if (state) {
      query['address.state'] = { $regex: state, $options: 'i' };
    }

    // Get centers with pagination
    const centers = await Center.find(query)
      .populate('therapists', 'firstName lastName email')
      .populate('verifiedBy', 'firstName lastName')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalCenters = await Center.countDocuments(query);

    // Get detailed statistics for each center
    const centerReports = await Promise.all(
      centers.map(async (center) => {
        const [appointmentStats, feedbackStats, revenueStats] = await Promise.all([
          // Appointment statistics
          Appointment.aggregate([
            { $match: { center: center._id } },
            {
              $group: {
                _id: null,
                totalAppointments: { $sum: 1 },
                completedAppointments: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                },
                cancelledAppointments: {
                  $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
                },
                averageDuration: { $avg: '$duration' }
              }
            }
          ]),
          
          // Feedback statistics
          Feedback.getCenterStats(center._id),
          
          // Revenue statistics (last 30 days)
          Appointment.aggregate([
            {
              $match: {
                center: center._id,
                appointmentDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
                'payment.status': 'completed'
              }
            },
            {
              $group: {
                _id: null,
                monthlyRevenue: { $sum: '$payment.amount' },
                averageRevenuePerAppointment: { $avg: '$payment.amount' }
              }
            }
          ])
        ]);

        return {
          ...center.toObject(),
          analytics: {
            appointments: appointmentStats[0] || {
              totalAppointments: 0,
              completedAppointments: 0,
              cancelledAppointments: 0,
              averageDuration: 0
            },
            feedback: feedbackStats[0] || {
              totalFeedback: 0,
              averageOverallRating: 0,
              recommendationRate: 0
            },
            revenue: revenueStats[0] || {
              monthlyRevenue: 0,
              averageRevenuePerAppointment: 0
            }
          }
        };
      })
    );

    res.json({
      success: true,
      message: 'Center reports retrieved successfully',
      data: {
        centers: centerReports,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCenters / limit),
          totalItems: totalCenters,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Center reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving center reports',
      code: 'CENTER_REPORTS_ERROR'
    });
  }
};

// Get therapy adoption analytics
const getTherapyAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Bookings per center
    const bookingsPerCenter = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: '$center',
          totalBookings: { $sum: 1 },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$payment.status', 'completed'] },
                '$payment.amount',
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'centers',
          localField: '_id',
          foreignField: '_id',
          as: 'centerInfo'
        }
      },
      {
        $unwind: '$centerInfo'
      },
      {
        $project: {
          centerName: '$centerInfo.name',
          centerLocation: '$centerInfo.address.city',
          totalBookings: 1,
          completedBookings: 1,
          completionRate: {
            $multiply: [
              { $divide: ['$completedBookings', '$totalBookings'] },
              100
            ]
          },
          revenue: 1
        }
      },
      {
        $sort: { totalBookings: -1 }
      }
    ]);

    // Therapy popularity
    const therapyPopularity = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: {
            category: '$service.category',
            name: '$service.name'
          },
          count: { $sum: 1 },
          averagePrice: { $avg: '$service.price' },
          totalRevenue: {
            $sum: {
              $cond: [
                { $eq: ['$payment.status', 'completed'] },
                '$payment.amount',
                0
              ]
            }
          },
          averageRating: { $avg: '$rating.patientRating.score' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $group: {
          _id: '$_id.category',
          therapies: {
            $push: {
              name: '$_id.name',
              count: '$count',
              averagePrice: '$averagePrice',
              totalRevenue: '$totalRevenue',
              averageRating: '$averageRating'
            }
          },
          totalCount: { $sum: '$count' }
        }
      },
      {
        $sort: { totalCount: -1 }
      }
    ]);

    // Geographic distribution
    const geographicDistribution = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: start, $lte: end }
        }
      },
      {
        $lookup: {
          from: 'centers',
          localField: 'center',
          foreignField: '_id',
          as: 'centerInfo'
        }
      },
      {
        $unwind: '$centerInfo'
      },
      {
        $group: {
          _id: {
            state: '$centerInfo.address.state',
            city: '$centerInfo.address.city'
          },
          appointmentCount: { $sum: 1 },
          uniquePatients: { $addToSet: '$patient' },
          averageRating: { $avg: '$rating.patientRating.score' }
        }
      },
      {
        $project: {
          state: '$_id.state',
          city: '$_id.city',
          appointmentCount: 1,
          uniquePatients: { $size: '$uniquePatients' },
          averageRating: 1
        }
      },
      {
        $group: {
          _id: '$state',
          cities: {
            $push: {
              name: '$city',
              appointmentCount: '$appointmentCount',
              uniquePatients: '$uniquePatients',
              averageRating: '$averageRating'
            }
          },
          stateTotal: { $sum: '$appointmentCount' }
        }
      },
      {
        $sort: { stateTotal: -1 }
      }
    ]);

    // Monthly trend analysis
    const monthlyTrend = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$appointmentDate' },
            month: { $month: '$appointmentDate' },
            category: '$service.category'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month'
          },
          categories: {
            $push: {
              category: '$_id.category',
              count: '$count'
            }
          },
          totalAppointments: { $sum: '$count' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Transform therapy popularity for pie chart
    const therapyPopularityForChart = therapyPopularity.map(category => ({
      name: category._id,
      count: category.totalCount
    }));

    // Transform monthly trend for line chart
    const revenueTrend = monthlyTrend.map(month => ({
      date: `${month._id.year}-${String(month._id.month).padStart(2, '0')}`,
      revenue: month.categories.reduce((sum, cat) => sum + (cat.revenue || 0), 0)
    }));

    // Calculate summary statistics
    const summary = {
      totalBookings: bookingsPerCenter.reduce((sum, center) => sum + center.totalBookings, 0),
      totalRevenue: bookingsPerCenter.reduce((sum, center) => sum + center.revenue, 0),
      averageCompletionRate: bookingsPerCenter.length > 0 
        ? bookingsPerCenter.reduce((sum, center) => sum + center.completionRate, 0) / bookingsPerCenter.length 
        : 0
    };

    res.json({
      success: true,
      message: 'Therapy analytics retrieved successfully',
      data: {
        bookingsPerCenter,
        therapyPopularity: therapyPopularityForChart,
        geographicDistribution,
        monthlyTrend,
        revenueTrend,
        summary,
        dateRange: { start, end }
      }
    });

  } catch (error) {
    console.error('Therapy analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving therapy analytics',
      code: 'THERAPY_ANALYTICS_ERROR'
    });
  }
};

// Get compliance checks
const getComplianceChecks = async (req, res) => {
  try {
    // Centers with compliance issues
    const complianceIssues = await Center.find({
      'complianceStatus.overallStatus': { $in: ['non-compliant', 'under-review', 'pending'] }
    })
    .populate('verifiedBy', 'firstName lastName')
    .select('name address complianceStatus contactInfo registrationNumber')
    .sort({ 'complianceStatus.complianceScore': 1 })
    .lean();

    // Transform data for frontend
    const transformedComplianceIssues = complianceIssues.map(center => ({
      _id: center._id,
      centerName: center.name,
      centerLocation: `${center.address?.city}, ${center.address?.state}`,
      complianceStatus: center.complianceStatus,
      issues: center.complianceStatus?.issues || []
    }));

    // Pending certifications
    const pendingCertifications = await Center.aggregate([
      {
        $match: {
          'certifications.status': 'pending'
        }
      },
      {
        $project: {
          name: 1,
          'address.city': 1,
          'address.state': 1,
          pendingCertifications: {
            $filter: {
              input: '$certifications',
              cond: { $eq: ['$$this.status', 'pending'] }
            }
          }
        }
      }
    ]);

    // Expired certifications
    const expiredCertifications = await Center.aggregate([
      {
        $match: {
          'certifications.expiryDate': { $lt: new Date() },
          'certifications.status': 'active'
        }
      },
      {
        $project: {
          name: 1,
          'address.city': 1,
          'address.state': 1,
          expiredCertifications: {
            $filter: {
              input: '$certifications',
              cond: {
                $and: [
                  { $eq: ['$$this.status', 'active'] },
                  { $lt: ['$$this.expiryDate', new Date()] }
                ]
              }
            }
          }
        }
      }
    ]);

    // Upcoming audit schedules
    const upcomingAudits = await Center.find({
      'complianceStatus.nextAuditDate': {
        $gte: new Date(),
        $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // next 30 days
      }
    })
    .select('name address complianceStatus.nextAuditDate complianceStatus.lastAuditDate')
    .sort({ 'complianceStatus.nextAuditDate': 1 });

    // Compliance score distribution
    const complianceDistribution = await Center.aggregate([
      {
        $match: {
          'complianceStatus.complianceScore': { $exists: true }
        }
      },
      {
        $bucket: {
          groupBy: '$complianceStatus.complianceScore',
          boundaries: [0, 25, 50, 75, 90, 100],
          default: 'other',
          output: {
            count: { $sum: 1 },
            centers: { $push: { name: '$name', score: '$complianceStatus.complianceScore' } }
          }
        }
      }
    ]);

    res.json({
      success: true,
      message: 'Compliance checks retrieved successfully',
      data: {
        complianceIssues: transformedComplianceIssues,
        pendingCertifications,
        expiredCertifications,
        upcomingAudits,
        complianceDistribution,
        summary: {
          totalIssues: transformedComplianceIssues.length,
          pendingCerts: pendingCertifications.length,
          expiredCerts: expiredCertifications.length,
          upcomingAudits: upcomingAudits.length
        }
      }
    });

  } catch (error) {
    console.error('Compliance checks error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving compliance checks',
      code: 'COMPLIANCE_CHECKS_ERROR'
    });
  }
};

// Export data (CSV/PDF)
const exportData = async (req, res) => {
  try {
    const { type, format = 'csv', startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    let data = [];
    let filename = '';

    switch (type) {
      case 'appointments':
        data = await Appointment.find({
          appointmentDate: { $gte: start, $lte: end }
        })
        .populate('patient', 'firstName lastName email phone')
        .populate('therapist', 'firstName lastName')
        .populate('center', 'name address.city address.state')
        .select('appointmentId appointmentDate appointmentTime service status payment.amount')
        .lean();
        filename = `appointments_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}`;
        break;

      case 'centers':
        data = await Center.find({})
        .populate('verifiedBy', 'firstName lastName')
        .select('name registrationNumber address contactInfo complianceStatus statistics')
        .lean();
        filename = 'centers_report';
        break;

      case 'revenue':
        data = await Appointment.aggregate([
          {
            $match: {
              appointmentDate: { $gte: start, $lte: end },
              'payment.status': 'completed'
            }
          },
          {
            $lookup: {
              from: 'centers',
              localField: 'center',
              foreignField: '_id',
              as: 'centerInfo'
            }
          },
          {
            $unwind: '$centerInfo'
          },
          {
            $project: {
              appointmentId: 1,
              appointmentDate: 1,
              centerName: '$centerInfo.name',
              serviceCategory: '$service.category',
              serviceName: '$service.name',
              amount: '$payment.amount',
              paymentMethod: '$payment.method'
            }
          }
        ]);
        filename = `revenue_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}`;
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid export type. Supported types: appointments, centers, revenue',
          code: 'INVALID_EXPORT_TYPE'
        });
    }

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${filename}.csv`);
      
      // Convert data to CSV format
      if (data.length > 0) {
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => 
          Object.values(row).map(value => 
            typeof value === 'object' && value !== null ? JSON.stringify(value) : value
          ).join(',')
        );
        res.send([headers, ...rows].join('\n'));
      } else {
        res.send('No data available for the specified criteria');
      }
    } else {
      // For JSON format or future PDF support
      res.json({
        success: true,
        message: 'Data exported successfully',
        data,
        filename: `${filename}.json`
      });
    }

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while exporting data',
      code: 'EXPORT_ERROR'
    });
  }
};

// Manage center verification
const updateCenterVerification = async (req, res) => {
  try {
    const { centerId } = req.params;
    const { isVerified, notes } = req.body;

    const center = await Center.findById(centerId);
    if (!center) {
      return res.status(404).json({
        success: false,
        message: 'Center not found',
        code: 'CENTER_NOT_FOUND'
      });
    }

    // Update verification status
    center.isVerified = isVerified;
    if (isVerified) {
      center.verificationDate = new Date();
      center.verifiedBy = req.user._id;
    }

    // Add admin notes
    if (notes) {
      center.adminNotes.push({
        note: notes,
        addedBy: req.user._id,
        addedAt: new Date()
      });
    }

    await center.save();

    // Send notification to center about verification status
    const notificationTitle = isVerified ? 'Center Verified Successfully' : 'Center Verification Updated';
    const notificationMessage = isVerified 
      ? 'Congratulations! Your center has been verified and is now live on the platform.'
      : 'Your center verification status has been updated. Please check your center dashboard for details.';

    // Create notification (assuming center has associated users)
    // This would be implemented when we have the notification system

    res.json({
      success: true,
      message: 'Center verification status updated successfully',
      data: { center }
    });

  } catch (error) {
    console.error('Center verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while updating center verification',
      code: 'CENTER_VERIFICATION_ERROR'
    });
  }
};

module.exports = {
  getDashboardStats,
  getCenterReports,
  getTherapyAnalytics,
  getComplianceChecks,
  exportData,
  updateCenterVerification
};
