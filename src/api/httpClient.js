import { 
  API_CONFIG, 
  getAuthToken, 
  getRefreshToken, 
  setAuthToken, 
  setRefreshToken,
  removeAuthToken,
  HTTP_STATUS,
  ERROR_MESSAGES 
} from './config';

class HttpClient {
  constructor() {
    this.baseURL = API_CONFIG.baseURL;
    this.timeout = API_CONFIG.timeout;
    this.isRefreshing = false;
    this.failedQueue = [];
  }

  // Create request configuration
  createRequestConfig(options = {}) {
    const config = {
      method: options.method || 'GET',
      headers: {
        ...API_CONFIG.headers,
        ...options.headers,
      },
      timeout: options.timeout || this.timeout,
    };

    // Add auth token if available
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add body for non-GET requests
    if (options.data && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
      if (options.data instanceof FormData) {
        // Remove Content-Type for FormData to let browser set it with boundary
        delete config.headers['Content-Type'];
        config.body = options.data;
      } else {
        config.body = JSON.stringify(options.data);
      }
    }

    return config;
  }

  // Process queue after token refresh
  processQueue(error, token = null) {
    this.failedQueue.forEach(({ resolve, reject }) => {
      if (error) {
        reject(error);
      } else {
        resolve(token);
      }
    });

    this.failedQueue = [];
  }

  // Refresh access token
  async refreshAccessToken() {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        const { token, refreshToken: newRefreshToken } = data.data;
        setAuthToken(token);
        setRefreshToken(newRefreshToken);
        return token;
      } else {
        throw new Error('Invalid token refresh response');
      }
    } catch (error) {
      removeAuthToken();
      window.location.href = '/login';
      throw error;
    }
  }

  // Handle HTTP errors
  handleHttpError(response, data) {
    const error = new Error(data?.message || ERROR_MESSAGES.GENERIC_ERROR);
    error.status = response.status;
    error.code = data?.code;
    error.errors = data?.errors;

    switch (response.status) {
      case HTTP_STATUS.BAD_REQUEST:
        error.message = data?.message || ERROR_MESSAGES.VALIDATION_ERROR;
        break;
      case HTTP_STATUS.UNAUTHORIZED:
        error.message = ERROR_MESSAGES.UNAUTHORIZED;
        break;
      case HTTP_STATUS.FORBIDDEN:
        error.message = ERROR_MESSAGES.FORBIDDEN;
        break;
      case HTTP_STATUS.NOT_FOUND:
        error.message = ERROR_MESSAGES.NOT_FOUND;
        break;
      case HTTP_STATUS.UNPROCESSABLE_ENTITY:
        error.message = data?.message || ERROR_MESSAGES.VALIDATION_ERROR;
        break;
      case HTTP_STATUS.INTERNAL_SERVER_ERROR:
        error.message = ERROR_MESSAGES.SERVER_ERROR;
        break;
      default:
        error.message = data?.message || ERROR_MESSAGES.GENERIC_ERROR;
    }

    return error;
  }

  // Make HTTP request
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    try {
      const config = this.createRequestConfig(options);
      
      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = { message: await response.text() };
      }

      // Handle successful responses
      if (response.ok) {
        return data;
      }

      // Handle 401 (Unauthorized) with token refresh
      if (response.status === HTTP_STATUS.UNAUTHORIZED && getRefreshToken()) {
        if (!this.isRefreshing) {
          this.isRefreshing = true;

          try {
            const newToken = await this.refreshAccessToken();
            this.isRefreshing = false;
            this.processQueue(null, newToken);

            // Retry original request with new token
            const retryConfig = this.createRequestConfig(options);
            const retryResponse = await fetch(url, retryConfig);
            const retryData = retryResponse.ok 
              ? await retryResponse.json() 
              : { message: await retryResponse.text() };

            if (retryResponse.ok) {
              return retryData;
            } else {
              throw this.handleHttpError(retryResponse, retryData);
            }
          } catch (refreshError) {
            this.isRefreshing = false;
            this.processQueue(refreshError, null);
            throw refreshError;
          }
        } else {
          // If already refreshing, wait in queue
          return new Promise((resolve, reject) => {
            this.failedQueue.push({
              resolve: () => {
                // Retry request after token refresh
                this.request(endpoint, options).then(resolve).catch(reject);
              },
              reject,
            });
          });
        }
      }

      // Handle other HTTP errors
      throw this.handleHttpError(response, data);

    } catch (error) {
      if (error.name === 'AbortError') {
        const timeoutError = new Error(ERROR_MESSAGES.TIMEOUT);
        timeoutError.isTimeout = true;
        throw timeoutError;
      }

      if (!error.status) {
        // Network or other errors
        const networkError = new Error(ERROR_MESSAGES.NETWORK_ERROR);
        networkError.isNetworkError = true;
        throw networkError;
      }

      throw error;
    }
  }

  // HTTP methods
  async get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  async post(endpoint, data, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', data });
  }

  async put(endpoint, data, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', data });
  }

  async patch(endpoint, data, options = {}) {
    return this.request(endpoint, { ...options, method: 'PATCH', data });
  }

  async delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  // Upload file
  async upload(endpoint, file, additionalData = {}, options = {}) {
    const formData = new FormData();
    formData.append('file', file);
    
    Object.keys(additionalData).forEach(key => {
      formData.append(key, additionalData[key]);
    });

    return this.request(endpoint, {
      ...options,
      method: 'POST',
      data: formData,
    });
  }

  // Download file
  async download(endpoint, filename, options = {}) {
    try {
      const config = this.createRequestConfig(options);
      const response = await fetch(`${this.baseURL}${endpoint}`, config);

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'File downloaded successfully' };
    } catch (error) {
      throw new Error('Failed to download file');
    }
  }

  // Cancel all pending requests (useful for component unmounting)
  cancelAllRequests() {
    // This would require maintaining a list of active AbortControllers
    // For simplicity, we'll just clear the failed queue
    this.failedQueue = [];
  }
}

// Create and export singleton instance
const httpClient = new HttpClient();
export default httpClient;
