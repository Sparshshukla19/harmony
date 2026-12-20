import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as favouritesApi from '../api/favourites.js';
import { errorMessage } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tracks, setTracks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const pending = useRef(new Set());

  const refresh = useCallback(async () => {
    try {
      setTracks(await favouritesApi.listFavourites());
      setLoaded(true);
    } catch {
      /* keep whatever we had */
    }
  }, []);

  const userId = user?._id;
  useEffect(() => {
    if (userId) refresh();
    else {
      setTracks([]);
      setLoaded(false);
    }
  }, [userId, refresh]);

  // A liked YouTube result has no _id until it's saved, so also index by video id.
  const { ids, videoIds } = useMemo(
    () => ({
      ids: new Set(tracks.map((t) => String(t._id))),
      videoIds: new Set(tracks.map((t) => t.youtubeVideoId).filter(Boolean)),
    }),
    [tracks]
  );

  const isLiked = useCallback(
    (track) =>
      Boolean(
        track &&
          ((track._id && ids.has(String(track._id))) ||
            (track.youtubeVideoId && videoIds.has(track.youtubeVideoId)))
      ),
    [ids, videoIds]
  );

  const toggleLike = useCallback(
    async (track) => {
      const key = track._id || track.youtubeVideoId;
      if (pending.current.has(key)) return; // ignore double-taps
      pending.current.add(key);
      try {
        const result = await favouritesApi.toggleFavourite(track, !isLiked(track));
        const savedId = String(result.track._id);
        setTracks((prev) => {
          const without = prev.filter((t) => String(t._id) !== savedId);
          return result.liked ? [result.track, ...without] : without;
        });
        toast(result.liked ? 'Added to Liked Songs' : 'Removed from Liked Songs', 'success', 2000);
      } catch (err) {
        toast(errorMessage(err, 'Could not update Liked Songs'), 'error');
      } finally {
        pending.current.delete(key);
      }
    },
    [isLiked, toast]
  );

  const value = useMemo(
    () => ({ tracks, loaded, isLiked, toggleLike, refresh }),
    [tracks, loaded, isLiked, toggleLike, refresh]
  );

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites() {
  const ctx = useContext(FavouritesContext);
  if (!ctx) throw new Error('useFavourites must be used inside <FavouritesProvider>');
  return ctx;
}
