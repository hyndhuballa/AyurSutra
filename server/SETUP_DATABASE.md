# Database Setup Guide

## Current Status
✅ **Backend Server**: Ready and configured
✅ **All Services**: Socket.IO, Cron Jobs, Auth, Admin routes
❌ **Database**: MongoDB not connected

## Quick Setup Options

### Option 1: MongoDB Atlas (Recommended - No Installation Required)
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a free account and cluster
3. Get your connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/ayursutra`)
4. Update your `.env` file:
   ```env
   MONGODB_URI=mongodb+srv://your-username:your-password@your-cluster.mongodb.net/ayursutra?retryWrites=true&w=majority
   ```

### Option 2: Install MongoDB Locally
1. Download from [MongoDB Community Download](https://www.mongodb.com/try/download/community)
2. Run installer → Choose "Complete" setup
3. During installation, ensure "Install MongoDB as a Service" is checked
4. MongoDB will start automatically
5. Your `.env` already has: `MONGODB_URI=mongodb://localhost:27017/ayursutra`

### Option 3: Use MongoDB Compass (GUI Tool)
1. Download [MongoDB Compass](https://www.mongodb.com/products/compass)
2. Use it to manage your database visually
3. Connect to either Atlas or local MongoDB

## Test Your Connection

After setting up MongoDB, restart the server:
```bash
npm start
```

You should see:
```
🚀 Server is running on port 5000
📊 Admin Dashboard: http://localhost:5000/api/admin/dashboard/stats
🏥 Health Check: http://localhost:5000/api/health
🔐 Authentication: http://localhost:5000/api/auth
✅ MongoDB connected to: ayursutra
📡 Socket.IO server initialized on port 5000
⏰ Cron jobs initialized and scheduled
```

## Available Endpoints After Connection

### Health Check
- `GET http://localhost:5000/api/health`

### Authentication
- `POST http://localhost:5000/api/auth/register`
- `POST http://localhost:5000/api/auth/login`

### Admin Dashboard
- `GET http://localhost:5000/api/admin/dashboard/stats`
- `GET http://localhost:5000/api/admin/centers/report`

### WebSocket Events
- Real-time notifications
- Appointment updates
- Center-specific events

## Next Steps After Database Connection
1. ✅ Test API endpoints
2. ✅ Create sample data
3. ✅ Build frontend dashboard
4. ✅ Test real-time features

## Troubleshooting

### Common Issues:
1. **Connection Refused**: MongoDB service not running
2. **Authentication Failed**: Wrong credentials in connection string
3. **Network Error**: Firewall or network restrictions

### Solutions:
- Check Windows Services for "MongoDB"
- Verify `.env` file settings
- Test connection with MongoDB Compass first
