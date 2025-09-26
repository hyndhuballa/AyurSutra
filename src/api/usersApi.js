import httpClient from './httpClient';
import { API_ENDPOINTS } from './config';

export const usersApi = {
  // Get all users
  getAll: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.USERS.LIST}?${queryParams}`
        : API_ENDPOINTS.USERS.LIST;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  },

  // Get user by ID
  getById: async (id) => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.USERS.GET(id));
      return response;
    } catch (error) {
      console.error('Get user by ID error:', error);
      throw error;
    }
  },

  // Update user
  update: async (id, userData) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.USERS.UPDATE(id), userData);
      return response;
    } catch (error) {
      console.error('Update user error:', error);
      throw error;
    }
  },

  // Get therapists
  getTherapists: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.USERS.THERAPISTS}?${queryParams}`
        : API_ENDPOINTS.USERS.THERAPISTS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get therapists error:', error);
      throw error;
    }
  },

  // Get patients
  getPatients: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.USERS.PATIENTS}?${queryParams}`
        : API_ENDPOINTS.USERS.PATIENTS;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get patients error:', error);
      throw error;
    }
  }
};

export default usersApi;
