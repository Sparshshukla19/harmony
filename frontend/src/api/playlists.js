import client from './client.js';
import { trackRef } from '../utils/track.js';

export const listPlaylists = () => client.get('/playlists').then((r) => r.data.playlists);
export const getPlaylist = (id) => client.get(`/playlists/${id}`).then((r) => r.data.playlist);
export const createPlaylist = (name, description = '') =>
  client.post('/playlists', { name, description }).then((r) => r.data.playlist);
export const updatePlaylist = (id, patch) =>
  client.patch(`/playlists/${id}`, patch).then((r) => r.data.playlist);
export const deletePlaylist = (id) => client.delete(`/playlists/${id}`);
export const addToPlaylist = (id, track) =>
  client.post(`/playlists/${id}/tracks`, trackRef(track)).then((r) => r.data);
export const removeFromPlaylist = (id, trackId) =>
  client.delete(`/playlists/${id}/tracks/${trackId}`);
