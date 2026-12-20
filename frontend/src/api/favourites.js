import client from './client.js';
import { trackRef } from '../utils/track.js';

export const listFavourites = () => client.get('/favourites').then((r) => r.data.tracks);

export const toggleFavourite = (track, liked) =>
  client.post('/favourites/toggle', { ...trackRef(track), liked }).then((r) => r.data);
