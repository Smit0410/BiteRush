import axios from 'axios';

const DEFAULT_API_URL = 'http://localhost:5000/api';

// Accept VITE_API_URL with or without the /api suffix (and without duplicate
// /api segments), so every request goes to <backend>/api/<path>.
export const normalizeApiBaseUrl = (rawUrl) => {
  const value = String(rawUrl || '').trim();
  if (!value) return DEFAULT_API_URL;

  const withoutTrailingSlash = value.replace(/\/+$/, '');
  const withoutApiSuffix = withoutTrailingSlash.replace(/(?:\/api)+$/i, '');
  return `${withoutApiSuffix}/api`;
};

const api = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_URL),
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('biterush_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    // An expired or invalid session sends the user back to the login page.
    // A failed login attempt itself stays on the page and shows the message.
    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('biterush_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }

    // Keep the HTTP status available so callers can detect 403/409 responses.
    const body = error.response?.data || { message: error.message || 'Network error' };
    return Promise.reject({ ...body, status, statusCode: body.statusCode || status });
  }
);

export default api;
