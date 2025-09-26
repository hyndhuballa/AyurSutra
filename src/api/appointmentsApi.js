import httpClient from './httpClient';
import { API_ENDPOINTS } from './config';

export const appointmentsApi = {
  // Get all appointments with pagination and filters
  getAll: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.APPOINTMENTS.LIST}?${queryParams}`
        : API_ENDPOINTS.APPOINTMENTS.LIST;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get appointments error:', error);
      throw error;
    }
  },

  // Get appointment by ID
  getById: async (id) => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.APPOINTMENTS.GET(id));
      return response;
    } catch (error) {
      console.error('Get appointment by ID error:', error);
      throw error;
    }
  },

  // Create new appointment
  create: async (appointmentData) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.APPOINTMENTS.CREATE, appointmentData);
      return response;
    } catch (error) {
      console.error('Create appointment error:', error);
      throw error;
    }
  },

  // Update appointment
  update: async (id, appointmentData) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.APPOINTMENTS.UPDATE(id), appointmentData);
      return response;
    } catch (error) {
      console.error('Update appointment error:', error);
      throw error;
    }
  },

  // Cancel appointment
  cancel: async (id, reason) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.APPOINTMENTS.CANCEL(id), { reason });
      return response;
    } catch (error) {
      console.error('Cancel appointment error:', error);
      throw error;
    }
  },

  // Reschedule appointment
  reschedule: async (id, newDateTime, reason) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.APPOINTMENTS.RESCHEDULE(id), {
        newDateTime,
        reason
      });
      return response;
    } catch (error) {
      console.error('Reschedule appointment error:', error);
      throw error;
    }
  },

  // Get upcoming appointments
  getUpcoming: async (userId, userRole) => {
    try {
      const params = new URLSearchParams({ userId, userRole }).toString();
      const endpoint = `${API_ENDPOINTS.APPOINTMENTS.UPCOMING}?${params}`;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get upcoming appointments error:', error);
      throw error;
    }
  },

  // Get user appointments
  getUserAppointments: async (userId, params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams
        ? `${API_ENDPOINTS.APPOINTMENTS.USER_APPOINTMENTS(userId)}?${queryParams}`
        : API_ENDPOINTS.APPOINTMENTS.USER_APPOINTMENTS(userId);
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get user appointments error:', error);
      throw error;
    }
  }
};

export default appointmentsApi;
