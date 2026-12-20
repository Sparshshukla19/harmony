import { API_URL } from '../api/client.js';

const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE_URL || API_URL.replace(/\/api\/?$/, '')).replace(
  /\/$/,
  ''
);

/** Turns "/api/tracks/:id/cover" into an absolute URL; leaves absolute URLs alone. */
export function mediaUrl(path) {
  if (!path) return '';
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return `${MEDIA_BASE}${path}`;
}
