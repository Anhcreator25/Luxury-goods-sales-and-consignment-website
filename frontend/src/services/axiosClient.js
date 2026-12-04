import axios from 'axios';
import { authStorage } from '../utils/authStorage';

// Shared Axios client for all API calls
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to every request header
axiosClient.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Return response data or clean error message
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => Promise.reject(error.response ? error.response.data : error.message)
);

export default axiosClient;