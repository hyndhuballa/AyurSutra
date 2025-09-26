const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// API configuration
export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
};

// Storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'ayursutra_access_token',
  REFRESH_TOKEN: 'ayursutra_refresh_token',
  USER_DATA: 'ayursutra_user_data',
};

// Get auth token from localStorage
export const getAuthToken = () => {
  return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
};

// Set auth token in localStorage
export const setAuthToken = (token) => {
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
};

// Remove auth token from localStorage
export const removeAuthToken = () => {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER_DATA);
};

// Get refresh token
export const getRefreshToken = () => {
  return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
};

// Set refresh token
export const setRefreshToken = (token) => {
  localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
};

// Get stored user data
export const getUserData = () => {
  const userData = localStorage.getItem(STORAGE_KEYS.USER_DATA);
  return userData ? JSON.parse(userData) : null;
};

// Set user data
export const setUserData = (userData) => {
  localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(userData));
};

// Create API headers with authentication
export const createAuthHeaders = () => {
  const token = getAuthToken();
  return {
    ...API_CONFIG.headers,
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// API endpoints
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
    CHANGE_PASSWORD: '/auth/change-password',
    VERIFY_EMAIL: '/auth/verify',
  },
  
  // Admin
  ADMIN: {
    DASHBOARD_STATS: '/admin/dashboard/stats',
    CENTER_REPORTS: '/admin/centers/reports',
    THERAPY_ANALYTICS: '/admin/analytics/therapy',
    COMPLIANCE_CHECKS: '/admin/compliance/checks',
    EXPORT_DATA: '/admin/export',
    UPDATE_CENTER_VERIFICATION: (centerId) => `/admin/centers/${centerId}/verification`,
    USERS: '/admin/users',
    UPDATE_USER_STATUS: (userId) => `/admin/users/${userId}/status`,
    SYSTEM_HEALTH: '/admin/system/health',
    ACTIVITIES: '/admin/activities',
  },
  
  // Centers
  CENTERS: {
    LIST: '/centers',
    GET: (id) => `/centers/${id}`,
    CREATE: '/centers',
    UPDATE: (id) => `/centers/${id}`,
    DELETE: (id) => `/centers/${id}`,
    SEARCH: '/centers/search',
    BY_LOCATION: '/centers/by-location',
  },
  
  // Appointments
  APPOINTMENTS: {
    LIST: '/appointments',
    GET: (id) => `/appointments/${id}`,
    CREATE: '/appointments',
    UPDATE: (id) => `/appointments/${id}`,
    DELETE: (id) => `/appointments/${id}`,
    USER_APPOINTMENTS: (userId) => `/appointments/user/${userId}`,
    UPCOMING: '/appointments/upcoming',
    RESCHEDULE: (id) => `/appointments/${id}/reschedule`,
    CANCEL: (id) => `/appointments/${id}/cancel`,
  },
  
  // Users
  USERS: {
    LIST: '/users',
    GET: (id) => `/users/${id}`,
    UPDATE: (id) => `/users/${id}`,
    THERAPISTS: '/users/therapists',
    PATIENTS: '/users/patients',
  },
  
  // Feedback
  FEEDBACK: {
    LIST: '/feedback',
    GET: (id) => `/feedback/${id}`,
    CREATE: '/feedback',
    UPDATE: (id) => `/feedback/${id}`,
    BY_CENTER: (centerId) => `/feedback/center/${centerId}`,
    BY_APPOINTMENT: (appointmentId) => `/feedback/appointment/${appointmentId}`,
    RECENT: '/feedback/recent',
    REQUIRING_ATTENTION: '/feedback/requiring-attention',
  },
  
  // Notifications
  NOTIFICATIONS: {
    LIST: '/notifications',
    GET: (id) => `/notifications/${id}`,
    MARK_READ: (id) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    UNREAD_COUNT: '/notifications/unread-count',
    DELETE: (id) => `/notifications/${id}`,
  },
  
  // Therapy Notes
  THERAPY_NOTES: {
    LIST: '/therapy-notes',
    GET: (id) => `/therapy-notes/${id}`,
    CREATE: '/therapy-notes',
    UPDATE: (id) => `/therapy-notes/${id}`,
    BY_PATIENT: (patientId) => `/therapy-notes/patient/${patientId}`,
    BY_THERAPIST: (therapistId) => `/therapy-notes/therapist/${therapistId}`,
    BY_APPOINTMENT: (appointmentId) => `/therapy-notes/appointment/${appointmentId}`,
  },
};

// HTTP status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
};

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access forbidden. Please contact support if you believe this is an error.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'Server error. Please try again later.',
  TIMEOUT: 'Request timed out. Please try again.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
};

// Success messages
export const SUCCESS_MESSAGES = {
  LOGIN: 'Successfully logged in!',
  LOGOUT: 'Successfully logged out!',
  REGISTER: 'Account created successfully!',
  PROFILE_UPDATE: 'Profile updated successfully!',
  PASSWORD_CHANGE: 'Password changed successfully!',
  APPOINTMENT_CREATED: 'Appointment booked successfully!',
  APPOINTMENT_UPDATED: 'Appointment updated successfully!',
  APPOINTMENT_CANCELLED: 'Appointment cancelled successfully!',
  FEEDBACK_SUBMITTED: 'Feedback submitted successfully!',
  DATA_SAVED: 'Data saved successfully!',
  DATA_DELETED: 'Data deleted successfully!',
};

export default API_CONFIG;
