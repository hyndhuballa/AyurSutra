// API Configuration and Utilities
export { 
  default as httpClient 
} from './httpClient';

export {
  API_CONFIG,
  API_ENDPOINTS,
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  getAuthToken,
  setAuthToken,
  removeAuthToken,
  getRefreshToken,
  setRefreshToken,
  getUserData,
  setUserData,
  createAuthHeaders
} from './config';

// Service APIs
export { default as authApi } from './authApi';
export { default as adminApi } from './adminApi';

// Additional API services (to be created)
export { centersApi } from './centersApi';
export { appointmentsApi } from './appointmentsApi';
export { usersApi } from './usersApi';
export { notificationsApi } from './notificationsApi';

// Utility function to handle common API operations
export const apiUtils = {
  // Format error messages for display
  formatErrorMessage: (error) => {
    if (error.errors && Array.isArray(error.errors)) {
      return error.errors.join(', ');
    }
    return error.message || 'An unexpected error occurred';
  },

  // Check if error is network related
  isNetworkError: (error) => {
    return error.isNetworkError || error.code === 'NETWORK_ERROR';
  },

  // Check if error is authentication related
  isAuthError: (error) => {
    return error.status === 401 || error.code === 'UNAUTHORIZED';
  },

  // Check if error is validation related
  isValidationError: (error) => {
    return error.status === 400 || error.status === 422 || error.code === 'VALIDATION_ERROR';
  },

  // Retry function for failed API calls
  retry: async (fn, maxRetries = 3, delay = 1000) => {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        
        // Don't retry auth errors or validation errors
        if (apiUtils.isAuthError(error) || apiUtils.isValidationError(error)) {
          throw error;
        }
        
        // Wait before retrying
        if (i < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        }
      }
    }
    
    throw lastError;
  },

  // Debounce function for API calls (useful for search)
  debounce: (fn, delay) => {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      return new Promise((resolve, reject) => {
        timeoutId = setTimeout(async () => {
          try {
            const result = await fn(...args);
            resolve(result);
          } catch (error) {
            reject(error);
          }
        }, delay);
      });
    };
  },

  // Cache for API responses
  cache: new Map(),

  // Get cached response
  getCached: (key) => {
    const cached = apiUtils.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    return null;
  },

  // Set cached response
  setCached: (key, data, ttl = 300000) => { // 5 minutes default TTL
    apiUtils.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  },

  // Clear cache
  clearCache: (key) => {
    if (key) {
      apiUtils.cache.delete(key);
    } else {
      apiUtils.cache.clear();
    }
  },

  // Create cache key from endpoint and params
  createCacheKey: (endpoint, params = {}) => {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {});
    return `${endpoint}:${JSON.stringify(sortedParams)}`;
  },

  // Cached API call wrapper
  cachedCall: async (fn, cacheKey, ttl) => {
    const cached = apiUtils.getCached(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await fn();
    apiUtils.setCached(cacheKey, result, ttl);
    return result;
  },

  // Batch API calls
  batch: async (calls, options = {}) => {
    const { 
      maxConcurrent = 5, 
      delayBetweenBatches = 100,
      continueOnError = false 
    } = options;

    const results = [];
    const errors = [];

    for (let i = 0; i < calls.length; i += maxConcurrent) {
      const batch = calls.slice(i, i + maxConcurrent);
      
      try {
        const batchResults = await Promise.allSettled(batch.map(call => call()));
        
        batchResults.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            results.push(result.value);
          } else {
            errors.push({
              index: i + index,
              error: result.reason
            });
            
            if (!continueOnError) {
              throw result.reason;
            }
          }
        });

        // Delay between batches to avoid overwhelming the server
        if (i + maxConcurrent < calls.length && delayBetweenBatches > 0) {
          await new Promise(resolve => setTimeout(resolve, delayBetweenBatches));
        }
      } catch (error) {
        if (!continueOnError) {
          throw error;
        }
      }
    }

    return { results, errors };
  },

  // Generate query string from object
  buildQueryString: (params) => {
    const filtered = Object.entries(params)
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => [key, Array.isArray(value) ? value.join(',') : value]);
    
    return new URLSearchParams(filtered).toString();
  },

  // Parse error response
  parseError: (error) => {
    if (error.response) {
      // Server responded with error status
      return {
        status: error.response.status,
        message: error.response.data?.message || error.message,
        code: error.response.data?.code,
        errors: error.response.data?.errors
      };
    } else if (error.request) {
      // Network error
      return {
        status: 0,
        message: 'Network error. Please check your connection.',
        code: 'NETWORK_ERROR',
        isNetworkError: true
      };
    } else {
      // Other error
      return {
        status: 500,
        message: error.message || 'An unexpected error occurred',
        code: 'GENERIC_ERROR'
      };
    }
  },

  // Format date for API calls
  formatDate: (date) => {
    if (date instanceof Date) {
      return date.toISOString().split('T')[0];
    }
    return date;
  },

  // Format datetime for API calls
  formatDateTime: (date) => {
    if (date instanceof Date) {
      return date.toISOString();
    }
    return date;
  },

  // Validate required fields
  validateRequired: (data, requiredFields) => {
    const missing = [];
    requiredFields.forEach(field => {
      if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
        missing.push(field);
      }
    });
    
    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }
  },

  // Clean up object by removing undefined/null values
  cleanObject: (obj) => {
    const cleaned = {};
    Object.entries(obj).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (typeof value === 'object' && !Array.isArray(value)) {
          const nestedCleaned = apiUtils.cleanObject(value);
          if (Object.keys(nestedCleaned).length > 0) {
            cleaned[key] = nestedCleaned;
          }
        } else if (Array.isArray(value) && value.length > 0) {
          cleaned[key] = value;
        } else if (typeof value !== 'object') {
          cleaned[key] = value;
        }
      }
    });
    return cleaned;
  }
};

// Export all APIs and utilities
export default {
  authApi,
  adminApi,
  apiUtils,
  httpClient,
  config: {
    API_CONFIG,
    API_ENDPOINTS,
    HTTP_STATUS,
    ERROR_MESSAGES,
    SUCCESS_MESSAGES
  }
};
