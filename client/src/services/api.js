import axios from 'axios';

export const getStoredToken = () =>
  localStorage.getItem('token') || sessionStorage.getItem('token');

export const clearStoredAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Automatically attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/invalid sessions cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const hadToken = Boolean(getStoredToken());
      const url = error.config?.url || '';
      // Avoid clearing auth on failed login/register or guest live-join checks
      if (hadToken && !url.includes('/auth/login') && !url.includes('/live/join')) {
        clearStoredAuth();
        window.dispatchEvent(new CustomEvent('quizify:session-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
