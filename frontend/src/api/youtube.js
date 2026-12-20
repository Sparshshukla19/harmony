import client from './client.js';

export const searchYouTube = (q) =>
  client.get('/youtube/search', { params: { q } }).then((r) => r.data);

export const resolveYouTube = (payload) =>
  client.post('/youtube/resolve', payload).then((r) => r.data.track);
