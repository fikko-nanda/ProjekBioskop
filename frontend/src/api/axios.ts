import axios from 'axios';
import { showAlert } from '../utils/Alert';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
});

// Interceptor Request: Tempelkan Token jika valid
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');

  // Pastikan token benar-benar ada dan bukan string "null" / "undefined"
  if (token && token !== 'null' && token !== 'undefined') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor Response: Penanganan Sesi Habis (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.error('Unauthorized (401) pada URL:', error.config?.url);

      // Bersihkan penyimpanan lokal
      localStorage.removeItem('access_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (window.location.pathname !== '/login') {
        showAlert.error('Sesi login Anda telah habis atau tidak sah. Silakan login kembali.');

        setTimeout(() => {
          window.location.href = '/login';
        }, 1200);
      }
    }
    return Promise.reject(error);
  }
);

export default api;