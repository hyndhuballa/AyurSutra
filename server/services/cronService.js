const cron = require('node-cron');
const { Appointment } = require("../models");
const { Notification } = require("../models");
const { User } = require("../models");
const { Center } = require("../models");
const socketService = require('./socketService');

class CronService {
  constructor() {
    this.jobs = new Map();
    this.isInitialized = false;
  }

  // Initialize all cron jobs
  initialize() {
    if (this.isInitialized) {
      console.log('Cron service already initialized');
      return;
    }

    console.log('Initializing cron service...');

    // Appointment reminder jobs
    this.setupAppointmentReminders();
    
    // Notification cleanup jobs
    this.setupNotificationCleanup();
    
    // Compliance monitoring jobs
    this.setupComplianceMonitoring();
    
    // Health check jobs
    this.setupHealthChecks();
    
    // Birthday wishes
    this.setupBirthdayWishes();
    
    // Seasonal wellness notifications
    this.setupSeasonalWellness();

    this.isInitialized = true;
    console.log('Cron service initialized successfully');
  }

  // Setup appointment reminder jobs
  setupAppointmentReminders() {
    // 24-hour reminder - runs every hour to check for appointments tomorrow
    const reminder24h = cron.schedule('0 * * * *', async () => {
      try {
        await this.send24HourReminders();
      } catch (error) {
        console.error('Error in 24-hour reminder job:', error);
      }
    }, { scheduled: false });

    // 2-hour reminder - runs every 15 minutes to check for appointments in 2 hours
    const reminder2h = cron.schedule('*/15 * * * *', async () => {
      try {
        await this.send2HourReminders();
      } catch (error) {
        console.error('Error in 2-hour reminder job:', error);
      }
    }, { scheduled: false });

    // Post-appointment follow-up - runs daily at 8 PM
    const followUp = cron.schedule('0 20 * * *', async () => {
      try {
        await this.sendPostAppointmentFollowUp();
      } catch (error) {
        console.error('Error in post-appointment follow-up job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('reminder24h', reminder24h);
    this.jobs.set('reminder2h', reminder2h);
    this.jobs.set('followUp', followUp);

    // Start the jobs
    reminder24h.start();
    reminder2h.start();
    followUp.start();

    console.log('Appointment reminder jobs scheduled');
  }

  // Setup notification cleanup jobs
  setupNotificationCleanup() {
    // Clean expired notifications - runs daily at 2 AM
    const cleanupExpired = cron.schedule('0 2 * * *', async () => {
      try {
        const result = await Notification.cleanupExpired();
        console.log(`Cleaned up ${result.deletedCount} expired notifications`);
      } catch (error) {
        console.error('Error in notification cleanup job:', error);
      }
    }, { scheduled: false });

    // Process pending notifications - runs every 5 minutes
    const processPending = cron.schedule('*/5 * * * *', async () => {
      try {
        await this.processPendingNotifications();
      } catch (error) {
        console.error('Error in pending notifications job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('cleanupExpired', cleanupExpired);
    this.jobs.set('processPending', processPending);

    cleanupExpired.start();
    processPending.start();

    console.log('Notification cleanup jobs scheduled');
  }

  // Setup compliance monitoring jobs
  setupComplianceMonitoring() {
    // Check for expiring certifications - runs daily at 9 AM
    const certificationCheck = cron.schedule('0 9 * * *', async () => {
      try {
        await this.checkExpiringCertifications();
      } catch (error) {
        console.error('Error in certification check job:', error);
      }
    }, { scheduled: false });

    // Audit reminder - runs monthly on the 1st at 9 AM
    const auditReminder = cron.schedule('0 9 1 * *', async () => {
      try {
        await this.sendAuditReminders();
      } catch (error) {
        console.error('Error in audit reminder job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('certificationCheck', certificationCheck);
    this.jobs.set('auditReminder', auditReminder);

    certificationCheck.start();
    auditReminder.start();

    console.log('Compliance monitoring jobs scheduled');
  }

  // Setup health check jobs
  setupHealthChecks() {
    // System health check - runs every 30 minutes
    const healthCheck = cron.schedule('*/30 * * * *', async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        console.error('Error in health check job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('healthCheck', healthCheck);
    healthCheck.start();

    console.log('Health check jobs scheduled');
  }

  // Setup birthday wishes
  setupBirthdayWishes() {
    // Birthday wishes - runs daily at 8 AM
    const birthdayWishes = cron.schedule('0 8 * * *', async () => {
      try {
        await this.sendBirthdayWishes();
      } catch (error) {
        console.error('Error in birthday wishes job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('birthdayWishes', birthdayWishes);
    birthdayWishes.start();

    console.log('Birthday wishes job scheduled');
  }

  // Setup seasonal wellness notifications
  setupSeasonalWellness() {
    // Seasonal wellness tips - runs weekly on Monday at 7 AM
    const seasonalWellness = cron.schedule('0 7 * * 1', async () => {
      try {
        await this.sendSeasonalWellnessTips();
      } catch (error) {
        console.error('Error in seasonal wellness job:', error);
      }
    }, { scheduled: false });

    this.jobs.set('seasonalWellness', seasonalWellness);
    seasonalWellness.start();

    console.log('Seasonal wellness job scheduled');
  }

  // Send 24-hour appointment reminders
  async send24HourReminders() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    const appointments = await Appointment.find({
      appointmentDate: {
        $gte: tomorrow,
        $lt: dayAfterTomorrow
      },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('patient', 'firstName lastName email phone')
    .populate('therapist', 'firstName lastName')
    .populate('center', 'name address');

    for (const appointment of appointments) {
      // Check if reminder already sent
      const existingReminder = appointment.reminders.find(r => 
        r.type === 'email' && 
        Math.abs(new Date(r.scheduledFor) - new Date(appointment.appointmentDate)) <= 24 * 60 * 60 * 1000
      );

      if (existingReminder && existingReminder.sent) {
        continue;
      }

      // Create notification for patient
      const patientNotification = new Notification({
        recipient: appointment.patient._id,
        title: 'Appointment Reminder - Tomorrow',
        message: `Your appointment with ${appointment.therapist.firstName} ${appointment.therapist.lastName} at ${appointment.center.name} is scheduled for tomorrow at ${appointment.appointmentTime}.`,
        type: 'appointment_reminder',
        priority: 'normal',
        category: 'appointment',
        channels: [
          { type: 'in-app' },
          { type: 'email' }
        ],
        data: {
          appointmentId: appointment._id,
          centerId: appointment.center._id
        },
        scheduledFor: new Date()
      });

      await patientNotification.save();

      // Send real-time notification
      if (socketService.isUserConnected(appointment.patient._id.toString())) {
        await socketService.sendNotification(
          appointment.patient._id.toString(),
          patientNotification
        );
      }

      // Send appointment reminder via socket
      await socketService.sendAppointmentReminder(
        appointment.appointmentId,
        appointment,
        '24-hour'
      );

      // Update appointment with reminder info
      appointment.reminders.push({
        type: 'email',
        scheduledFor: new Date(),
        sent: true,
        sentAt: new Date(),
        status: 'sent'
      });
      await appointment.save();

      console.log(`24-hour reminder sent for appointment ${appointment.appointmentId}`);
    }
  }

  // Send 2-hour appointment reminders
  async send2HourReminders() {
    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    // Find appointments within 2-hour window
    const appointments = await Appointment.find({
      appointmentDate: {
        $gte: now,
        $lte: twoHoursLater
      },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('patient', 'firstName lastName email phone')
    .populate('therapist', 'firstName lastName')
    .populate('center', 'name address');

    for (const appointment of appointments) {
      const appointmentDateTime = new Date(appointment.appointmentDate);
      const [hours, minutes] = appointment.appointmentTime.split(':').map(Number);
      appointmentDateTime.setHours(hours, minutes);

      // Check if appointment is approximately 2 hours away (within 15-minute window)
      const timeDiff = appointmentDateTime.getTime() - now.getTime();
      const hoursDiff = timeDiff / (1000 * 60 * 60);

      if (hoursDiff < 1.75 || hoursDiff > 2.25) {
        continue;
      }

      // Check if 2-hour reminder already sent
      const existingReminder = appointment.reminders.find(r => 
        r.type === 'sms' && 
        Math.abs(new Date(r.scheduledFor) - appointmentDateTime) <= 2.5 * 60 * 60 * 1000
      );

      if (existingReminder && existingReminder.sent) {
        continue;
      }

      // Create urgent notification for patient
      const patientNotification = new Notification({
        recipient: appointment.patient._id,
        title: 'Appointment Reminder - 2 Hours',
        message: `Your appointment is in 2 hours at ${appointment.appointmentTime}. Please arrive 15 minutes early.`,
        type: 'appointment_reminder',
        priority: 'high',
        category: 'appointment',
        channels: [
          { type: 'in-app' },
          { type: 'sms' }
        ],
        data: {
          appointmentId: appointment._id,
          centerId: appointment.center._id
        },
        scheduledFor: new Date()
      });

      await patientNotification.save();

      // Send real-time notification
      if (socketService.isUserConnected(appointment.patient._id.toString())) {
        await socketService.sendNotification(
          appointment.patient._id.toString(),
          patientNotification
        );
      }

      // Update appointment with reminder info
      appointment.reminders.push({
        type: 'sms',
        scheduledFor: new Date(),
        sent: true,
        sentAt: new Date(),
        status: 'sent'
      });
      await appointment.save();

      console.log(`2-hour reminder sent for appointment ${appointment.appointmentId}`);
    }
  }

  // Send post-appointment follow-up
  async sendPostAppointmentFollowUp() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const today = new Date(yesterday);
    today.setDate(today.getDate() + 1);

    const completedAppointments = await Appointment.find({
      appointmentDate: {
        $gte: yesterday,
        $lt: today
      },
      status: 'completed'
    })
    .populate('patient', 'firstName lastName email')
    .populate('therapist', 'firstName lastName')
    .populate('center', 'name');

    for (const appointment of completedAppointments) {
      // Check if follow-up already sent
      const existingFollowUp = await Notification.findOne({
        recipient: appointment.patient._id,
        type: 'treatment_follow_up',
        'data.appointmentId': appointment._id,
        createdAt: { $gte: yesterday }
      });

      if (existingFollowUp) {
        continue;
      }

      // Create follow-up notification
      const followUpNotification = new Notification({
        recipient: appointment.patient._id,
        title: 'How was your treatment?',
        message: `We hope your ${appointment.service.name} session went well. Please share your feedback to help us improve our services.`,
        type: 'treatment_follow_up',
        priority: 'normal',
        category: 'treatment',
        channels: [
          { type: 'in-app' },
          { type: 'email' }
        ],
        data: {
          appointmentId: appointment._id,
          centerId: appointment.center._id,
          url: `/feedback/appointment/${appointment._id}`,
          actionRequired: true
        },
        scheduledFor: new Date()
      });

      await followUpNotification.save();

      // Send real-time notification
      if (socketService.isUserConnected(appointment.patient._id.toString())) {
        await socketService.sendNotification(
          appointment.patient._id.toString(),
          followUpNotification
        );
      }

      console.log(`Follow-up notification sent for appointment ${appointment.appointmentId}`);
    }
  }

  // Process pending notifications
  async processPendingNotifications() {
    const pendingNotifications = await Notification.findPendingForSending();

    for (const notification of pendingNotifications) {
      try {
        // Send real-time notification if user is connected
        if (socketService.isUserConnected(notification.recipient.toString())) {
          await socketService.sendNotification(
            notification.recipient.toString(),
            notification
          );
        }

        // Update notification status
        notification.status = 'sent';
        await notification.save();

      } catch (error) {
        console.error(`Error processing notification ${notification._id}:`, error);
        await notification.scheduleRetry();
      }
    }

    if (pendingNotifications.length > 0) {
      console.log(`Processed ${pendingNotifications.length} pending notifications`);
    }
  }

  // Check for expiring certifications
  async checkExpiringCertifications() {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const centersWithExpiringCerts = await Center.find({
      'certifications.expiryDate': {
        $lte: thirtyDaysFromNow,
        $gte: new Date()
      },
      'certifications.status': 'active'
    });

    for (const center of centersWithExpiringCerts) {
      const expiringCerts = center.certifications.filter(cert =>
        cert.status === 'active' &&
        cert.expiryDate &&
        cert.expiryDate <= thirtyDaysFromNow &&
        cert.expiryDate >= new Date()
      );

      if (expiringCerts.length === 0) continue;

      // Create compliance alert for admins
      const adminUsers = await User.find({ role: 'admin', isActive: true });

      for (const admin of adminUsers) {
        const notification = new Notification({
          recipient: admin._id,
          title: 'Certification Expiring Soon',
          message: `Center "${center.name}" has ${expiringCerts.length} certification(s) expiring within 30 days.`,
          type: 'compliance_alert',
          priority: 'high',
          category: 'system',
          channels: [
            { type: 'in-app' },
            { type: 'email' }
          ],
          data: {
            centerId: center._id,
            url: `/admin/centers/${center._id}/compliance`,
            actionRequired: true
          },
          scheduledFor: new Date()
        });

        await notification.save();

        if (socketService.isUserConnected(admin._id.toString())) {
          await socketService.sendNotification(admin._id.toString(), notification);
        }
      }

      console.log(`Expiring certification alert sent for center: ${center.name}`);
    }
  }

  // Send audit reminders
  async sendAuditReminders() {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const centersForAudit = await Center.find({
      'complianceStatus.nextAuditDate': {
        $lte: nextMonth,
        $gte: new Date()
      }
    });

    for (const center of centersForAudit) {
      const adminUsers = await User.find({ role: 'admin', isActive: true });

      for (const admin of adminUsers) {
        const notification = new Notification({
          recipient: admin._id,
          title: 'Upcoming Compliance Audit',
          message: `Center "${center.name}" is scheduled for compliance audit on ${center.complianceStatus.nextAuditDate.toDateString()}.`,
          type: 'compliance_alert',
          priority: 'normal',
          category: 'system',
          channels: [
            { type: 'in-app' },
            { type: 'email' }
          ],
          data: {
            centerId: center._id,
            url: `/admin/centers/${center._id}/compliance`
          },
          scheduledFor: new Date()
        });

        await notification.save();
      }

      console.log(`Audit reminder sent for center: ${center.name}`);
    }
  }

  // Perform system health check
  async performHealthCheck() {
    try {
      const mongoose = require('mongoose');
      const dbStatus = mongoose.connection.readyState;

      if (dbStatus !== 1) { // 1 = connected
        console.error('Database connection issue detected');
        // Send alert to admins
        await this.sendSystemAlert('Database Connection Issue', 'Database connection is not stable');
      }

      // Check for high memory usage
      const memUsage = process.memoryUsage();
      const heapUsedMB = memUsage.heapUsed / 1024 / 1024;

      if (heapUsedMB > 500) { // Alert if using more than 500MB
        console.warn(`High memory usage detected: ${heapUsedMB.toFixed(2)}MB`);
        await this.sendSystemAlert('High Memory Usage', `Server memory usage: ${heapUsedMB.toFixed(2)}MB`);
      }

    } catch (error) {
      console.error('Health check failed:', error);
    }
  }

  // Send birthday wishes
  async sendBirthdayWishes() {
    const today = new Date();
    const todayMonth = today.getMonth() + 1;
    const todayDate = today.getDate();

    const usersWithBirthdays = await User.find({
      $expr: {
        $and: [
          { $eq: [{ $month: '$dateOfBirth' }, todayMonth] },
          { $eq: [{ $dayOfMonth: '$dateOfBirth' }, todayDate] }
        ]
      },
      isActive: true
    });

    for (const user of usersWithBirthdays) {
      const notification = new Notification({
        recipient: user._id,
        title: 'Happy Birthday! 🎉',
        message: `Wishing you a very happy birthday! May this year bring you good health and happiness.`,
        type: 'birthday_wish',
        priority: 'normal',
        category: 'marketing',
        channels: [
          { type: 'in-app' },
          { type: 'email' }
        ],
        scheduledFor: new Date()
      });

      await notification.save();

      if (socketService.isUserConnected(user._id.toString())) {
        await socketService.sendNotification(user._id.toString(), notification);
      }

      console.log(`Birthday wishes sent to: ${user.fullName}`);
    }
  }

  // Send seasonal wellness tips
  async sendSeasonalWellnessTips() {
    const activePatients = await User.find({ role: 'patient', isActive: true });

    // Simple seasonal tips based on current month
    const month = new Date().getMonth() + 1;
    let seasonalTip = '';

    if (month >= 3 && month <= 5) {
      seasonalTip = 'Spring is here! Focus on detox therapies and light exercises to rejuvenate your body.';
    } else if (month >= 6 && month <= 8) {
      seasonalTip = 'Summer wellness: Stay hydrated, avoid excessive sun exposure, and consider cooling Ayurvedic treatments.';
    } else if (month >= 9 && month <= 11) {
      seasonalTip = 'Autumn care: Strengthen your immunity and prepare your body for winter with warming treatments.';
    } else {
      seasonalTip = 'Winter wellness: Focus on warming therapies, oil massages, and immune-boosting treatments.';
    }

    for (const patient of activePatients) {
      const notification = new Notification({
        recipient: patient._id,
        title: 'Seasonal Wellness Tip',
        message: seasonalTip,
        type: 'seasonal_wellness',
        priority: 'low',
        category: 'marketing',
        channels: [
          { type: 'in-app' }
        ],
        scheduledFor: new Date()
      });

      await notification.save();
    }

    console.log(`Seasonal wellness tips sent to ${activePatients.length} patients`);
  }

  // Send system alert to admins
  async sendSystemAlert(title, message) {
    const adminUsers = await User.find({ role: 'admin', isActive: true });

    for (const admin of adminUsers) {
      const notification = new Notification({
        recipient: admin._id,
        title,
        message,
        type: 'system_announcement',
        priority: 'urgent',
        category: 'system',
        channels: [
          { type: 'in-app' },
          { type: 'email' }
        ],
        scheduledFor: new Date()
      });

      await notification.save();

      if (socketService.isUserConnected(admin._id.toString())) {
        await socketService.sendNotification(admin._id.toString(), notification);
      }
    }
  }

  // Stop all cron jobs
  stopAllJobs() {
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`Stopped cron job: ${name}`);
    });
    this.jobs.clear();
    this.isInitialized = false;
  }

  // Get job status
  getJobStatus() {
    const status = {};
    this.jobs.forEach((job, name) => {
      status[name] = {
        running: job.getStatus() === 'scheduled'
      };
    });
    return status;
  }
}

// Export singleton instance
module.exports = new CronService();
