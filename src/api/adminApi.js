import httpClient from './httpClient';
import { API_ENDPOINTS } from './config';

export const adminApi = {
  // Dashboard Analytics
  getDashboardStats: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.ADMIN.DASHBOARD_STATS}?${queryParams}`
        : API_ENDPOINTS.ADMIN.DASHBOARD_STATS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      throw error;
    }
  },

  // Center Reports
  getCenterReports: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.ADMIN.CENTER_REPORTS}?${queryParams}`
        : API_ENDPOINTS.ADMIN.CENTER_REPORTS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get center reports error:', error);
      throw error;
    }
  },

  // Therapy Analytics
  getTherapyAnalytics: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.ADMIN.THERAPY_ANALYTICS}?${queryParams}`
        : API_ENDPOINTS.ADMIN.THERAPY_ANALYTICS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get therapy analytics error:', error);
      throw error;
    }
  },

  // Compliance Checks
  getComplianceChecks: async () => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.ADMIN.COMPLIANCE_CHECKS);
      return response;
    } catch (error) {
      console.error('Get compliance checks error:', error);
      throw error;
    }
  },

  // Export Data
  exportData: async (type, format = 'csv', params = {}) => {
    try {
      const queryParams = new URLSearchParams({ 
        type, 
        format, 
        ...params 
      }).toString();
      const endpoint = `${API_ENDPOINTS.ADMIN.EXPORT_DATA}?${queryParams}`;
      
      if (format === 'csv') {
        // For CSV, we need to download the file
        const filename = `${type}_export_${new Date().toISOString().split('T')[0]}.${format}`;
        await httpClient.download(endpoint, filename);
        return { success: true, message: 'Export downloaded successfully' };
      } else {
        // For JSON, return the data
        const response = await httpClient.get(endpoint);
        return response;
      }
    } catch (error) {
      console.error('Export data error:', error);
      throw error;
    }
  },

  // Update Center Verification
  updateCenterVerification: async (centerId, verificationData) => {
    try {
      const endpoint = API_ENDPOINTS.ADMIN.UPDATE_CENTER_VERIFICATION(centerId);
      const response = await httpClient.put(endpoint, verificationData);
      return response;
    } catch (error) {
      console.error('Update center verification error:', error);
      throw error;
    }
  },

  // User Management
  getUsers: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.ADMIN.USERS}?${queryParams}`
        : API_ENDPOINTS.ADMIN.USERS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  },

  updateUserStatus: async (userId, isActive) => {
    try {
      const endpoint = API_ENDPOINTS.ADMIN.UPDATE_USER_STATUS(userId);
      const response = await httpClient.put(endpoint, { isActive });
      return response;
    } catch (error) {
      console.error('Update user status error:', error);
      throw error;
    }
  },

  // System Health
  getSystemHealth: async () => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.ADMIN.SYSTEM_HEALTH);
      return response;
    } catch (error) {
      console.error('Get system health error:', error);
      throw error;
    }
  },

  // Activities/Audit Log
  getActivities: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.ADMIN.ACTIVITIES}?${queryParams}`
        : API_ENDPOINTS.ADMIN.ACTIVITIES;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get activities error:', error);
      throw error;
    }
  },

  // Analytics helper functions
  getPopularTherapies: async (dateRange = {}) => {
    try {
      const analytics = await adminApi.getTherapyAnalytics(dateRange);
      return analytics.data.therapyPopularity;
    } catch (error) {
      console.error('Get popular therapies error:', error);
      throw error;
    }
  },

  getBookingsPerCenter: async (dateRange = {}) => {
    try {
      const analytics = await adminApi.getTherapyAnalytics(dateRange);
      return analytics.data.bookingsPerCenter;
    } catch (error) {
      console.error('Get bookings per center error:', error);
      throw error;
    }
  },

  getGeographicDistribution: async (dateRange = {}) => {
    try {
      const analytics = await adminApi.getTherapyAnalytics(dateRange);
      return analytics.data.geographicDistribution;
    } catch (error) {
      console.error('Get geographic distribution error:', error);
      throw error;
    }
  },

  getRevenueAnalytics: async (dateRange = {}) => {
    try {
      const stats = await adminApi.getDashboardStats(dateRange);
      return {
        totalRevenue: stats.data.overview.totalRevenue,
        monthlyTrend: stats.data.trends.monthlyTrend,
      };
    } catch (error) {
      console.error('Get revenue analytics error:', error);
      throw error;
    }
  },

  // Compliance helper functions
  getCentersWithIssues: async () => {
    try {
      const compliance = await adminApi.getComplianceChecks();
      return compliance.data.complianceIssues;
    } catch (error) {
      console.error('Get centers with issues error:', error);
      throw error;
    }
  },

  getExpiringCertifications: async () => {
    try {
      const compliance = await adminApi.getComplianceChecks();
      return compliance.data.expiredCertifications;
    } catch (error) {
      console.error('Get expiring certifications error:', error);
      throw error;
    }
  },

  getUpcomingAudits: async () => {
    try {
      const compliance = await adminApi.getComplianceChecks();
      return compliance.data.upcomingAudits;
    } catch (error) {
      console.error('Get upcoming audits error:', error);
      throw error;
    }
  },

  // Bulk operations
  bulkUpdateUserStatus: async (userIds, isActive) => {
    try {
      const promises = userIds.map(userId => 
        adminApi.updateUserStatus(userId, isActive)
      );
      const results = await Promise.allSettled(promises);
      
      const successful = results.filter(result => result.status === 'fulfilled').length;
      const failed = results.filter(result => result.status === 'rejected').length;
      
      return {
        success: true,
        message: `Updated ${successful} users successfully. ${failed} failed.`,
        successful,
        failed
      };
    } catch (error) {
      console.error('Bulk update user status error:', error);
      throw error;
    }
  },

  // Dashboard summary for quick overview
  getDashboardSummary: async () => {
    try {
      const [stats, compliance] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getComplianceChecks()
      ]);

      return {
        overview: stats.data.overview,
        complianceSummary: compliance.data.summary,
        trends: stats.data.trends
      };
    } catch (error) {
      console.error('Get dashboard summary error:', error);
      throw error;
    }
  },

  // Search and filter helpers
  searchCenters: async (query, filters = {}) => {
    try {
      const params = {
        search: query,
        ...filters
      };
      const response = await adminApi.getCenterReports(params);
      return response.data.centers;
    } catch (error) {
      console.error('Search centers error:', error);
      throw error;
    }
  },

  searchUsers: async (query, filters = {}) => {
    try {
      const params = {
        search: query,
        ...filters
      };
      const response = await adminApi.getUsers(params);
      return response.data.users;
    } catch (error) {
      console.error('Search users error:', error);
      throw error;
    }
  },

  // Real-time updates (would be used with WebSocket)
  subscribeToUpdates: (callback) => {
    // This would be implemented with WebSocket connection
    // For now, it's a placeholder
    console.log('Subscribe to real-time updates not implemented yet');
    return () => {
      console.log('Unsubscribe from updates');
    };
  }
};

export default adminApi;
