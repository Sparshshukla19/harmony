import { mediaUrl } from './media.js';

/** Stable React key / identity for any track (saved Track doc or raw YouTube result). */
export const trackKey = (track) =>
  track._id ? String(track._id) : `yt:${track.youtubeVideoId}`;

/** Body the API accepts wherever a track is referenced. */
export function trackRef(track) {
  if (track._id) return { trackId: track._id };
  return {
    youtube: {
      youtubeVideoId: track.youtubeVideoId,
      title: track.title,
      artist: track.artist,
      coverUrl: track.coverUrl,
      durationSec: track.durationSec,
    },
  };
}

export const coverSrc = (track) => mediaUrl(track?.coverUrl);

/** YouTube search results have no `source`/`_id` yet; give them the unified shape. */
export const fromYouTubeResult = (result) => ({ source: 'youtube', ...result });
