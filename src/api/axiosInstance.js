import axios from 'axios';
import { notification } from 'antd';

import logger from '../utils/logger';

export const TOKEN_STORAGE_KEY = 'spa_auth_token';

export const axiosInstance = axios.create({
  baseURL: 'https://dev.natureland.hipster-virtual.com/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

function safeGetErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.detail ||
    error?.message ||
    'Unknown error'
  );
}

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      logger.error('AUTH_UNAUTHORIZED', error);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      delete axiosInstance.defaults.headers.common.Authorization;
      window.location.pathname = '/';
      return Promise.reject(error);
    }

    if (status === 500) {
      logger.error('API_SERVER_ERROR', error);
      notification.error({
        message: 'Server error',
        description: safeGetErrorMessage(error),
      });
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
