import axios from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://api.doctordoorstep.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from localStorage (patient token or admin token)
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const isAdminPage = window.location.pathname.startsWith('/admin');
    const token = isAdminPage ? localStorage.getItem('adminToken') : localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Centralized error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      // Same rule as the request interceptor: the current page decides which session expired. Admin pages
      // also call shared endpoints (/services, /cms, ...), so the request URL is not a reliable signal.
      const isAdminPage = window.location.pathname.startsWith('/admin');
      
      // Do not redirect if already on the login page, so the component can show the error
      if (window.location.pathname !== '/login' && window.location.pathname !== '/admin/login') {
        if (isAdminPage) {
          localStorage.removeItem('adminToken');
          window.location.href = '/admin/login';
        } else {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);
