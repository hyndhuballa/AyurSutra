import httpClient from './httpClient';
import { API_ENDPOINTS } from './config';

export const notificationsApi = {
  // Get all notifications
  getAll: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.NOTIFICATIONS.LIST}?${queryParams}`
        : API_ENDPOINTS.NOTIFICATIONS.LIST;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get notifications error:', error);
      throw error;
    }
  },

  // Get notification by ID
  getById: async (id) => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.NOTIFICATIONS.GET(id));
      return response;
    } catch (error) {
      console.error('Get notification by ID error:', error);
      throw error;
    }
  },

  // Mark notification as read
  markAsRead: async (id) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
      return response;
    } catch (error) {
      console.error('Mark notification as read error:', error);
      throw error;
    }
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
      return response;
    } catch (error) {
      console.error('Mark all notifications as read error:', error);
      throw error;
    }
  },

  // Get unread notification count
  getUnreadCount: async () => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
      return response;
    } catch (error) {
      console.error('Get unread count error:', error);
      throw error;
    }
  },

  // Delete notification
  delete: async (id) => {
    try {
      const response = await httpClient.delete(API_ENDPOINTS.NOTIFICATIONS.DELETE(id));
      return response;
    } catch (error) {
      console.error('Delete notification error:', error);
      throw error;
    }
  }
};

export default notificationsApi;
