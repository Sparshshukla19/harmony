import axios from 'axios';

// Falls back to "same host as the page, port 5000" so a phone that opened the app via
// your PC's LAN IP automatically talks to the API on that same IP.
export const API_URL =
  import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

export const TOKEN_KEY = 'harmony_token';
export const UNAUTHORIZED_EVENT = 'harmony:unauthorized';

// Generous timeout: free hosts (e.g. Render) put idle servers to sleep, and the first
// request after a nap can take about a minute while the server wakes up.
const client = axios.create({ baseURL: API_URL, timeout: 75_000 });

/** Fire-and-forget ping on app load so a sleeping free-tier server starts waking up early. */
export function wakeServer() {
  axios.get(`${API_URL}/health`, { timeout: 90_000 }).catch(() => {});
}

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isCredentialCheck = url.includes('/auth/login') || url.includes('/auth/signup');
    if (error.response?.status === 401 && !isCredentialCheck && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

export function errorMessage(error, fallback = 'Something went wrong') {
  if (error?.response?.data?.error?.message) return error.response.data.error.message;
  if (error?.code === 'ERR_NETWORK') {
    return `Cannot reach the server at ${API_URL}. Is the backend running, and is VITE_API_URL correct?`;
  }
  if (error?.code === 'ECONNABORTED') {
    return `No response from ${API_URL}. Check VITE_API_URL in frontend/.env and that the backend is running.`;
  }
  return fallback;
}

export default client;