import client from './client.js';

export const signup = (payload) => client.post('/auth/signup', payload).then((r) => r.data);
export const login = (payload) => client.post('/auth/login', payload).then((r) => r.data);
export const me = () => client.get('/auth/me').then((r) => r.data.user);
export const streamToken = () => client.post('/auth/stream-token').then((r) => r.data.token);
