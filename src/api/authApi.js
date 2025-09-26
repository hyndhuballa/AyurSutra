import httpClient from './httpClient';
import { API_ENDPOINTS, setAuthToken, setRefreshToken, setUserData, removeAuthToken } from './config';

export const authApi = {
  // Register new user
  register: async (userData) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.AUTH.REGISTER, userData);
      
      if (response.success && response.data) {
        const { user, token, refreshToken } = response.data;
        setAuthToken(token);
        setRefreshToken(refreshToken);
        setUserData(user);
        return response;
      }
      
      throw new Error(response.message || 'Registration failed');
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  },

  // Login user
  login: async (credentials) => {
    try {
      const response = await httpClient.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
      
      if (response.success && response.data) {
        const { user, token, refreshToken } = response.data;
        setAuthToken(token);
        setRefreshToken(refreshToken);
        setUserData(user);
        return response;
      }
      
      throw new Error(response.message || 'Login failed');
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },

  // Logout user
  logout: async () => {
    try {
      await httpClient.post(API_ENDPOINTS.AUTH.LOGOUT);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear local storage regardless of API response
      removeAuthToken();
    }
  },

  // Get user profile
  getProfile: async () => {
    try {
      const response = await httpClient.get(API_ENDPOINTS.AUTH.PROFILE);
      
      if (response.success && response.data) {
        setUserData(response.data.user);
        return response;
      }
      
      throw new Error(response.message || 'Failed to fetch profile');
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  },

  // Update user profile
  updateProfile: async (profileData) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.AUTH.PROFILE, profileData);
      
      if (response.success && response.data) {
        setUserData(response.data.user);
        return response;
      }
      
      throw new Error(response.message || 'Failed to update profile');
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  },

  // Change password
  changePassword: async (passwordData) => {
    try {
      const response = await httpClient.put(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, passwordData);
      return response;
    } catch (error) {
      console.error('Change password error:', error);
      throw error;
    }
  },

  // Verify email
  verifyEmail: async (token) => {
    try {
      const response = await httpClient.get(`${API_ENDPOINTS.AUTH.VERIFY_EMAIL}/${token}`);
      return response;
    } catch (error) {
      console.error('Email verification error:', error);
      throw error;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('ayursutra_access_token');
    return !!token;
  },

  // Get current user data from localStorage
  getCurrentUser: () => {
    const userData = localStorage.getItem('ayursutra_user_data');
    return userData ? JSON.parse(userData) : null;
  },

  // Check user role
  hasRole: (role) => {
    const user = authApi.getCurrentUser();
    return user && user.role === role;
  },

  // Check if user has any of the specified roles
  hasAnyRole: (roles) => {
    const user = authApi.getCurrentUser();
    return user && roles.includes(user.role);
  },

  // Social login (placeholder for future implementation)
  loginWithGoogle: async (googleToken) => {
    try {
      // This would be implemented when Google OAuth is set up
      throw new Error('Google login not implemented yet');
    } catch (error) {
      console.error('Google login error:', error);
      throw error;
    }
  },

  // Request password reset
  requestPasswordReset: async (email) => {
    try {
      const response = await httpClient.post('/auth/forgot-password', { email });
      return response;
    } catch (error) {
      console.error('Password reset request error:', error);
      throw error;
    }
  },

  // Reset password with token
  resetPassword: async (token, newPassword) => {
    try {
      const response = await httpClient.post(`/auth/reset-password/${token}`, {
        password: newPassword
      });
      return response;
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    }
  },

  // Resend email verification
  resendVerification: async () => {
    try {
      const response = await httpClient.post('/auth/resend-verification');
      return response;
    } catch (error) {
      console.error('Resend verification error:', error);
      throw error;
    }
  }
};

export default authApi;
