const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const { User } = require("../models");

class SocketService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socket
    this.rooms = new Map(); // room -> Set of userIds
  }

  // Initialize Socket.IO
  initialize(server) {
    this.io = socketIo(server, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      },
      transports: ['websocket', 'polling'],
      pingTimeout: 60000,
      pingInterval: 25000
    });

    this.setupMiddleware();
    this.setupEventHandlers();

    console.log('Socket.IO service initialized');
    return this.io;
  }

  // Setup authentication middleware
  setupMiddleware() {
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
        
        if (!token) {
          return next(new Error('Authentication error: No token provided'));
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        
        // Get user from database
        const user = await User.findById(decoded.userId).select('-password');
        if (!user || !user.isActive) {
          return next(new Error('Authentication error: Invalid user'));
        }

        // Attach user to socket
        socket.userId = user._id.toString();
        socket.userRole = user.role;
        socket.user = user;

        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication error: Invalid token'));
      }
    });
  }

  // Setup event handlers
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User connected: ${socket.userId} (${socket.userRole})`);
      
      // Store connected user
      this.connectedUsers.set(socket.userId, socket);
      
      // Join user to their personal room
      socket.join(`user:${socket.userId}`);
      
      // Join role-based rooms
      socket.join(`role:${socket.userRole}`);
      
      // Handle appointment updates
      this.setupAppointmentHandlers(socket);
      
      // Handle notifications
      this.setupNotificationHandlers(socket);
      
      // Handle center-specific events
      this.setupCenterHandlers(socket);
      
      // Handle disconnection
      socket.on('disconnect', (reason) => {
        console.log(`User disconnected: ${socket.userId}, reason: ${reason}`);
        this.connectedUsers.delete(socket.userId);
        this.removeFromAllRooms(socket.userId);
      });

      // Handle heartbeat/ping
      socket.on('ping', (callback) => {
        if (typeof callback === 'function') {
          callback('pong');
        }
      });
    });
  }

  // Setup appointment-related event handlers
  setupAppointmentHandlers(socket) {
    // Join appointment-specific room
    socket.on('join_appointment', (appointmentId) => {
      if (!appointmentId) return;
      
      socket.join(`appointment:${appointmentId}`);
      console.log(`User ${socket.userId} joined appointment room: ${appointmentId}`);
    });

    // Leave appointment room
    socket.on('leave_appointment', (appointmentId) => {
      if (!appointmentId) return;
      
      socket.leave(`appointment:${appointmentId}`);
      console.log(`User ${socket.userId} left appointment room: ${appointmentId}`);
    });

    // Handle appointment status updates from therapists
    socket.on('update_appointment_status', async (data) => {
      try {
        const { appointmentId, status, notes } = data;
        
        // Only therapists and admins can update appointment status
        if (!['therapist', 'admin'].includes(socket.userRole)) {
          socket.emit('error', { message: 'Unauthorized to update appointment status' });
          return;
        }

        // Broadcast to all users in the appointment room
        this.io.to(`appointment:${appointmentId}`).emit('appointment_status_updated', {
          appointmentId,
          status,
          notes,
          updatedBy: {
            id: socket.userId,
            name: socket.user.fullName,
            role: socket.userRole
          },
          timestamp: new Date()
        });

        console.log(`Appointment ${appointmentId} status updated to ${status} by ${socket.userId}`);
      } catch (error) {
        console.error('Error updating appointment status:', error);
        socket.emit('error', { message: 'Failed to update appointment status' });
      }
    });

    // Handle real-time notes during therapy session
    socket.on('session_note', (data) => {
      try {
        const { appointmentId, note, type } = data;
        
        // Only therapists can send session notes
        if (socket.userRole !== 'therapist') {
          socket.emit('error', { message: 'Only therapists can send session notes' });
          return;
        }

        // Broadcast to appointment room (excluding sender)
        socket.to(`appointment:${appointmentId}`).emit('session_note_received', {
          appointmentId,
          note,
          type,
          from: {
            id: socket.userId,
            name: socket.user.fullName
          },
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Error sending session note:', error);
        socket.emit('error', { message: 'Failed to send session note' });
      }
    });
  }

  // Setup notification handlers
  setupNotificationHandlers(socket) {
    // Mark notification as read
    socket.on('mark_notification_read', async (notificationId) => {
      try {
        const Notification = require('../models/Notification');
        await Notification.findByIdAndUpdate(
          notificationId,
          { isRead: true, readAt: new Date() },
          { new: true }
        );

        // Acknowledge to sender
        socket.emit('notification_marked_read', { notificationId });
      } catch (error) {
        console.error('Error marking notification as read:', error);
        socket.emit('error', { message: 'Failed to mark notification as read' });
      }
    });

    // Get unread notification count
    socket.on('get_unread_count', async () => {
      try {
        const Notification = require('../models/Notification');
        const count = await Notification.countDocuments({
          recipient: socket.userId,
          isRead: false,
          scheduledFor: { $lte: new Date() }
        });

        socket.emit('unread_notification_count', { count });
      } catch (error) {
        console.error('Error getting unread notification count:', error);
        socket.emit('error', { message: 'Failed to get notification count' });
      }
    });
  }

  // Setup center-specific handlers
  setupCenterHandlers(socket) {
    // Join center room (for therapists and center admins)
    socket.on('join_center', (centerId) => {
      if (!centerId) return;
      
      // Only therapists and admins can join center rooms
      if (!['therapist', 'admin', 'govt'].includes(socket.userRole)) {
        socket.emit('error', { message: 'Unauthorized to join center room' });
        return;
      }

      socket.join(`center:${centerId}`);
      console.log(`User ${socket.userId} joined center room: ${centerId}`);
    });

    // Leave center room
    socket.on('leave_center', (centerId) => {
      if (!centerId) return;
      socket.leave(`center:${centerId}`);
      console.log(`User ${socket.userId} left center room: ${centerId}`);
    });
  }

  // Emit event to specific user
  emitToUser(userId, event, data) {
    const socket = this.connectedUsers.get(userId);
    if (socket) {
      socket.emit(event, data);
      return true;
    }
    return false;
  }

  // Emit event to multiple users
  emitToUsers(userIds, event, data) {
    const results = userIds.map(userId => this.emitToUser(userId, event, data));
    return results.filter(Boolean).length; // Return count of successful emissions
  }

  // Emit to all users with specific role
  emitToRole(role, event, data) {
    this.io.to(`role:${role}`).emit(event, data);
  }

  // Emit to appointment participants
  emitToAppointment(appointmentId, event, data) {
    this.io.to(`appointment:${appointmentId}`).emit(event, data);
  }

  // Emit to center staff
  emitToCenter(centerId, event, data) {
    this.io.to(`center:${centerId}`).emit(event, data);
  }

  // Send notification to user
  async sendNotification(userId, notification) {
    try {
      // Send real-time notification
      const sent = this.emitToUser(userId, 'new_notification', notification);
      
      // Also send to user's personal room
      this.io.to(`user:${userId}`).emit('new_notification', notification);

      console.log(`Notification sent to user ${userId}: ${notification.title}`);
      return sent;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  // Send appointment reminder
  async sendAppointmentReminder(appointmentId, appointment, reminderType) {
    try {
      const reminderData = {
        type: 'appointment_reminder',
        reminderType,
        appointment: {
          id: appointment._id,
          appointmentId: appointment.appointmentId,
          date: appointment.appointmentDate,
          time: appointment.appointmentTime,
          service: appointment.service.name,
          center: appointment.center?.name,
          therapist: appointment.therapist ? 
            `${appointment.therapist.firstName} ${appointment.therapist.lastName}` : null
        },
        timestamp: new Date()
      };

      // Send to patient
      if (appointment.patient) {
        this.emitToUser(appointment.patient._id.toString(), 'appointment_reminder', reminderData);
      }

      // Send to therapist
      if (appointment.therapist) {
        this.emitToUser(appointment.therapist._id.toString(), 'appointment_reminder', reminderData);
      }

      console.log(`Appointment reminder sent for ${appointmentId} (${reminderType})`);
    } catch (error) {
      console.error('Error sending appointment reminder:', error);
    }
  }

  // Broadcast system announcement
  broadcastSystemAnnouncement(announcement) {
    this.io.emit('system_announcement', {
      ...announcement,
      timestamp: new Date()
    });
    console.log('System announcement broadcasted:', announcement.title);
  }

  // Remove user from all rooms
  removeFromAllRooms(userId) {
    this.rooms.forEach((userIds, room) => {
      userIds.delete(userId);
      if (userIds.size === 0) {
        this.rooms.delete(room);
      }
    });
  }

  // Get connected users count
  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }

  // Get users by role
  getUsersByRole(role) {
    const users = [];
    this.connectedUsers.forEach((socket, userId) => {
      if (socket.userRole === role) {
        users.push({
          userId,
          role: socket.userRole,
          connectedAt: socket.handshake.time
        });
      }
    });
    return users;
  }

  // Check if user is connected
  isUserConnected(userId) {
    return this.connectedUsers.has(userId);
  }

  // Get IO instance
  getIO() {
    return this.io;
  }
}

// Export singleton instance
module.exports = new SocketService();
