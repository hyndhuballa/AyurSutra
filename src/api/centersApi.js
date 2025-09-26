import httpClient from './httpClient';
import { API_ENDPOINTS } from './config';

export const centersApi = {
  // Get all centers with pagination and filters
  getAll: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = queryParams 
        ? `${API_ENDPOINTS.CENTERS.LIST}?${queryParams}`
        : API_ENDPOINTS.CENTERS.LIST;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get centers error:', error);
      throw error;
    }
  },

  // Get center by ID
  getById: async (id) => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.CENTERS.GET(id));
      return response;
    } catch (error) {
      console.error('Get center by ID error:', error);
      throw error;
    }
  },

  // Search centers
  search: async (query, filters = {}) => {
    try {
      const params = { q: query, ...filters };
      const queryParams = new URLSearchParams(params).toString();
      const endpoint = `${API_ENDPOINTS.CENTERS.SEARCH}?${queryParams}`;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Search centers error:', error);
      throw error;
    }
  },

  // Get centers by location
  getByLocation: async (city, state) => {
    try {
      const params = new URLSearchParams({ city, state }).toString();
      const endpoint = `${API_ENDPOINTS.CENTERS.BY_LOCATION}?${params}`;
      
      const response = await httpClient.get(endpoint);
      return response;
    } catch (error) {
      console.error('Get centers by location error:', error);
      throw error;
    }
  },

  // Create new center
  create: async (centerData) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.CENTERS.CREATE, centerData);
      return response;
    } catch (error) {
      console.error('Create center error:', error);
      throw error;
    }
  },

  // Update center
  update: async (id, centerData) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.CENTERS.UPDATE(id), centerData);
      return response;
    } catch (error) {
      console.error('Update center error:', error);
      throw error;
    }
  },

  // Delete center
  delete: async (id) => {
    try {
      const response = await httpClient.delete(API_ENDPOINTS.CENTERS.DELETE(id));
      return response;
    } catch (error) {
      console.error('Delete center error:', error);
      throw error;
    }
  }
};

export default centersApi;
