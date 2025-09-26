# AyurSutra API Documentation

## Overview
Complete REST API for the AyurSutra Ayurvedic Healthcare Management System with role-based authorization, real-time WebSocket communication, and automated background tasks.

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected endpoints require JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## User Roles
- **patient**: Can book appointments, view own data, provide feedback
- **therapist**: Can manage assigned appointments, view patient data, update treatment notes
- **admin**: Full system access, user management, center management
- **govt**: Government oversight, compliance monitoring, reporting

---

## 🔐 Authentication Endpoints

### POST /api/auth/register
Register a new user
- **Access**: Public
- **Body**: `{ firstName, lastName, email, password, role, phone?, dateOfBirth?, gender?, address? }`
- **Response**: `{ success, message, data: { user, token, refreshToken } }`

### POST /api/auth/login
User login
- **Access**: Public
- **Body**: `{ email, password, role? }`
- **Response**: `{ success, message, data: { user, token, refreshToken } }`

### POST /api/auth/refresh
Refresh access token
- **Access**: Public (requires refresh token)
- **Body**: `{ refreshToken }`
- **Response**: `{ success, message, data: { token, refreshToken } }`

### GET /api/auth/profile
Get current user profile
- **Access**: Private
- **Response**: `{ success, message, data: { user } }`

### PUT /api/auth/profile
Update user profile
- **Access**: Private
- **Body**: `{ firstName?, lastName?, phone?, address?, ... }`
- **Response**: `{ success, message, data: { user } }`

### PUT /api/auth/change-password
Change password
- **Access**: Private
- **Body**: `{ currentPassword, newPassword }`
- **Response**: `{ success, message }`

### POST /api/auth/logout
Logout user
- **Access**: Private
- **Response**: `{ success, message }`

---

## 👥 User Management Endpoints

### GET /api/users
Get all users (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Query**: `page?, limit?, role?, isActive?, search?, centerId?`
- **Response**: `{ success, data: { users, pagination } }`

### GET /api/users/:id
Get single user
- **Access**: Private (Admin/Govt/Self)
- **Response**: `{ success, data: { user, statistics } }`

### POST /api/users
Create new user (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Body**: `{ firstName, lastName, email, password, role, ... }`
- **Response**: `{ success, message, data: { user } }`

### PUT /api/users/:id
Update user
- **Access**: Private (Admin/Govt/Self)
- **Body**: `{ firstName?, lastName?, phone?, ... }`
- **Response**: `{ success, message, data: { user } }`

### DELETE /api/users/:id
Delete user (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Response**: `{ success, message }`

### GET /api/users/:id/appointments
Get user's appointments
- **Access**: Private (Admin/Govt/Self)
- **Query**: `page?, limit?, status?`
- **Response**: `{ success, data: { appointments, pagination } }`

### GET /api/users/therapists/center/:centerId
Get therapists by center
- **Access**: Public
- **Response**: `{ success, data: { therapists } }`

### GET /api/users/stats
Get user statistics (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Query**: `startDate?, endDate?`
- **Response**: `{ success, data: { totalUsers, usersByRole, registrationTrend } }`

---

## 🏥 Center Management Endpoints

### GET /api/centers
Get all centers
- **Access**: Public
- **Query**: `page?, limit?, city?, state?, isActive?, search?`
- **Response**: `{ success, data: { centers, pagination } }`

### GET /api/centers/:id
Get single center
- **Access**: Public
- **Response**: `{ success, data: { center, statistics } }`

### POST /api/centers
Create new center (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Body**: `{ name, description, address, phone, email, managerId?, services?, ... }`
- **Response**: `{ success, message, data: { center } }`

### PUT /api/centers/:id
Update center
- **Access**: Private (Admin/Govt/Manager)
- **Body**: `{ name?, description?, address?, ... }`
- **Response**: `{ success, message, data: { center } }`

### DELETE /api/centers/:id
Delete center (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Response**: `{ success, message, data: { center } }`

### GET /api/centers/:id/therapists
Get center therapists
- **Access**: Public
- **Response**: `{ success, data: { therapists } }`

### GET /api/centers/:id/services
Get center services
- **Access**: Public
- **Response**: `{ success, data: { services } }`

### GET /api/centers/:id/stats
Get center statistics
- **Access**: Private (Admin/Govt/Manager)
- **Query**: `startDate?, endDate?`
- **Response**: `{ success, data: { totalAppointments, therapistCount, appointmentsByStatus, serviceBreakdown, revenue } }`

---

## 📅 Appointment Management Endpoints

### GET /api/appointments
Get all appointments (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Query**: `page?, limit?, status?, centerId?, therapistId?, patientId?, startDate?, endDate?`
- **Response**: `{ success, data: { appointments, pagination } }`

### GET /api/appointments/my
Get user's appointments
- **Access**: Private
- **Query**: `page?, limit?, status?`
- **Response**: `{ success, data: { appointments, pagination } }`

### GET /api/appointments/:id
Get single appointment
- **Access**: Private (Patient/Therapist/Admin)
- **Response**: `{ success, data: { appointment } }`

### POST /api/appointments
Create new appointment
- **Access**: Private (Patient/Admin)
- **Body**: `{ centerId, therapistId?, serviceType, appointmentDate, appointmentTime, notes?, patientId? }`
- **Response**: `{ success, message, data: { appointment } }`

### PUT /api/appointments/:id
Update appointment
- **Access**: Private (Patient/Therapist/Admin)
- **Body**: `{ appointmentDate?, appointmentTime?, status?, notes?, therapistNotes?, treatmentPlan? }`
- **Response**: `{ success, message, data: { appointment } }`

### DELETE /api/appointments/:id
Cancel appointment
- **Access**: Private (Patient/Therapist/Admin)
- **Body**: `{ reason? }`
- **Response**: `{ success, message, data: { appointment } }`

### GET /api/appointments/stats
Get appointment statistics
- **Access**: Private (Admin/Therapist)
- **Query**: `startDate?, endDate?, centerId?`
- **Response**: `{ success, data: { totalAppointments, statusBreakdown, serviceBreakdown } }`

---

## 🔔 Notification Endpoints

### GET /api/notifications
Get user's notifications
- **Access**: Private
- **Query**: `page?, limit?, isRead?, type?, category?, priority?`
- **Response**: `{ success, data: { notifications, unreadCount, pagination } }`

### GET /api/notifications/:id
Get single notification
- **Access**: Private (Owner only)
- **Response**: `{ success, data: { notification } }`

### POST /api/notifications
Create notification (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Body**: `{ recipientId, title, message, type, priority?, category?, channels?, data?, scheduledFor? }`
- **Response**: `{ success, message, data: { notification } }`

### PUT /api/notifications/:id/read
Mark notification as read
- **Access**: Private (Owner only)
- **Response**: `{ success, message, data: { notification } }`

### PUT /api/notifications/read-all
Mark all notifications as read
- **Access**: Private
- **Response**: `{ success, message, data: { modifiedCount } }`

### DELETE /api/notifications/:id
Delete notification
- **Access**: Private (Owner/Admin)
- **Response**: `{ success, message }`

### GET /api/notifications/unread-count
Get unread notification count
- **Access**: Private
- **Response**: `{ success, data: { count } }`

### POST /api/notifications/bulk
Send bulk notifications (Admin only)
- **Access**: Private (Admin/Govt)
- **Body**: `{ recipientIds[], title, message, type, priority?, ... }`
- **Response**: `{ success, message, data: { count, notifications } }`

### GET /api/notifications/stats
Get notification statistics (Admin only)
- **Access**: Private (Admin/Govt)
- **Query**: `startDate?, endDate?`
- **Response**: `{ success, data: { totalNotifications, notificationsByType, readStats, channelStats } }`

---

## ⭐ Feedback Endpoints

### GET /api/feedback
Get all feedback (Admin/Govt only)
- **Access**: Private (Admin/Govt)
- **Query**: `page?, limit?, rating?, centerId?, therapistId?, appointmentId?, startDate?, endDate?`
- **Response**: `{ success, data: { feedback, pagination } }`

### GET /api/feedback/my
Get user's feedback
- **Access**: Private (Patient/Therapist)
- **Query**: `page?, limit?`
- **Response**: `{ success, data: { feedback, pagination } }`

### GET /api/feedback/:id
Get single feedback
- **Access**: Private (Patient/Therapist/Admin)
- **Response**: `{ success, data: { feedback } }`

### POST /api/feedback
Create feedback (Patient only)
- **Access**: Private (Patient)
- **Body**: `{ appointmentId, rating, comment?, categories?, wouldRecommend?, suggestions? }`
- **Response**: `{ success, message, data: { feedback } }`

### PUT /api/feedback/:id
Update feedback
- **Access**: Private (Patient/Admin)
- **Body**: `{ rating?, comment?, categories?, wouldRecommend?, suggestions? }`
- **Response**: `{ success, message, data: { feedback } }`

### DELETE /api/feedback/:id
Delete feedback
- **Access**: Private (Patient/Admin)
- **Response**: `{ success, message }`

### GET /api/feedback/center/:centerId
Get center feedback
- **Access**: Public
- **Query**: `page?, limit?, minRating?`
- **Response**: `{ success, data: { feedback, statistics, pagination } }`

### GET /api/feedback/therapist/:therapistId
Get therapist feedback
- **Access**: Public
- **Query**: `page?, limit?, minRating?`
- **Response**: `{ success, data: { feedback, statistics, pagination } }`

### GET /api/feedback/stats
Get feedback statistics
- **Access**: Private (Admin/Therapist)
- **Query**: `startDate?, endDate?, centerId?, therapistId?`
- **Response**: `{ success, data: { overview, ratingDistribution, topTherapists, topCenters } }`

---

## 🏛️ Admin Dashboard Endpoints

### GET /api/admin/dashboard/stats
Get dashboard statistics
- **Access**: Private (Admin/Govt)
- **Response**: `{ success, data: { users, appointments, centers, feedback, revenue } }`

### GET /api/admin/dashboard/center-reports
Get center reports
- **Access**: Private (Admin/Govt)
- **Response**: `{ success, data: { centers } }`

### GET /api/admin/dashboard/therapy-analytics
Get therapy analytics
- **Access**: Private (Admin/Govt)
- **Query**: `startDate?, endDate?`
- **Response**: `{ success, data: { bookingTrends, popularTherapies, centerPerformance } }`

### GET /api/admin/dashboard/compliance-checks
Get compliance status
- **Access**: Private (Admin/Govt)
- **Response**: `{ success, data: { pendingCertifications, incompleteRecords, expiringLicenses } }`

### GET /api/admin/dashboard/export
Export data (CSV/PDF)
- **Access**: Private (Admin/Govt)
- **Query**: `type, format, startDate?, endDate?`
- **Response**: File download or `{ success, data: { downloadUrl } }`

---

## 🌐 WebSocket Events

### Connection
```javascript
// Client connection with JWT token
const socket = io('http://localhost:5000', {
  auth: { token: 'your-jwt-token' }
});
```

### Appointment Events
- `join_appointment` - Join appointment room
- `leave_appointment` - Leave appointment room
- `update_appointment_status` - Update appointment status (Therapist/Admin)
- `appointment_status_updated` - Receive status updates
- `session_note` - Send session notes (Therapist)
- `session_note_received` - Receive session notes
- `appointment_reminder` - Receive appointment reminders

### Notification Events
- `new_notification` - Receive new notifications
- `mark_notification_read` - Mark notification as read
- `get_unread_count` - Get unread notification count
- `unread_notification_count` - Receive unread count

### Center Events
- `join_center` - Join center room (Therapist/Admin)
- `leave_center` - Leave center room

### System Events
- `system_announcement` - Receive system announcements
- `ping` - Heartbeat check
- `error` - Error messages

---

## 🤖 Background Tasks (Cron Jobs)

### Appointment Reminders
- **24-hour reminder**: Runs hourly, sends email notifications
- **2-hour reminder**: Runs every 15 minutes, sends SMS notifications
- **Post-appointment follow-up**: Runs daily at 8 PM

### Notification Management
- **Cleanup expired notifications**: Runs daily at 2 AM
- **Process pending notifications**: Runs every 5 minutes

### Compliance Monitoring
- **Check expiring certifications**: Runs daily at 9 AM
- **Audit reminders**: Runs monthly on the 1st

### Health Checks
- **System health monitoring**: Runs every 30 minutes

### Wellness Features
- **Birthday wishes**: Runs daily at 8 AM
- **Seasonal wellness tips**: Runs weekly on Monday at 7 AM

---

## 📊 Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "errors": ["Detailed error messages"]
}
```

### Pagination
```json
{
  "pagination": {
    "current": 1,
    "pages": 10,
    "total": 100
  }
}
```

---

## 🔒 Role-Based Access Control

### Permission Matrix

| Endpoint | Patient | Therapist | Admin | Govt |
|----------|---------|-----------|-------|------|
| GET /api/users | ❌ | ❌ | ✅ | ✅ |
| POST /api/appointments | ✅ | ❌ | ✅ | ✅ |
| PUT /api/appointments/:id | ✅* | ✅* | ✅ | ✅ |
| GET /api/centers | ✅ | ✅ | ✅ | ✅ |
| POST /api/centers | ❌ | ❌ | ✅ | ✅ |
| GET /api/feedback/stats | ❌ | ✅* | ✅ | ✅ |

*\* = Own resources only*

---

## 🚀 Getting Started

1. **Start the server**:
   ```bash
   npm start
   ```

2. **Health check**:
   ```bash
   GET http://localhost:5000/api/health
   ```

3. **Register a user**:
   ```bash
   POST http://localhost:5000/api/auth/register
   Content-Type: application/json
   
   {
     "firstName": "John",
     "lastName": "Doe",
     "email": "john@example.com",
     "password": "password123",
     "role": "patient"
   }
   ```

4. **Login**:
   ```bash
   POST http://localhost:5000/api/auth/login
   Content-Type: application/json
   
   {
     "email": "john@example.com",
     "password": "password123"
   }
   ```

5. **Use the token** in subsequent requests:
   ```bash
   Authorization: Bearer <received_token>
   ```

---

## 📝 Notes

- All timestamps are in ISO 8601 format
- File uploads support images up to 10MB
- Rate limiting is applied to authentication endpoints
- WebSocket connections require valid JWT tokens
- Background tasks run automatically when server starts
- All sensitive data is excluded from API responses
- Soft deletes are used for data integrity