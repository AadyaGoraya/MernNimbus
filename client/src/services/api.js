import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// Interceptor to automatically attach JWT token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('nimbus_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for consistent error extraction
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let message;
    if (error.response?.data?.error?.message) {
      message = error.response.data.error.message;
    } else if (error.response?.status === 429) {
      message = 'The server is temporarily rate-limited or waking up. Please wait a moment and try again.';
    } else if (error.code === 'ECONNABORTED') {
      message = 'Request timed out while waiting for the server to wake up. Please try again.';
    } else if (!error.response) {
      message = 'Cannot reach the weather server (it may be waking up, rate-limited, or blocked by a gateway).';
    } else {
      message = error.message || 'An unexpected network error occurred.';
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
