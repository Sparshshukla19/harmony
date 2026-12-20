import client from './client.js';
import { trackRef } from '../utils/track.js';

export const logPlay = (track) => client.post('/history', trackRef(track)).then((r) => r.data);
export const updateProgress = (eventId, patch) =>
  client.patch(`/history/${eventId}`, patch).then((r) => r.data.event);
export const recent = (limit = 20) =>
  client.get('/history/recent', { params: { limit } }).then((r) => r.data.items);
export const list = (page = 1, limit = 30) =>
  client.get('/history', { params: { page, limit } }).then((r) => r.data);
export const clear = () => client.delete('/history');
