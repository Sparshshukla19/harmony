import client from './client.js';

export const listTracks = (params) => client.get('/tracks', { params }).then((r) => r.data);
export const listMine = () => client.get('/tracks/mine').then((r) => r.data.tracks);

export const uploadTrack = (formData, onProgress) =>
  client
    .post('/tracks', formData, {
      timeout: 0, // large files on slow Wi-Fi
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    })
    .then((r) => r.data.track);

export const updateTrack = (id, formData) =>
  client.patch(`/tracks/${id}`, formData).then((r) => r.data.track);

export const deleteTrack = (id) => client.delete(`/tracks/${id}`);
