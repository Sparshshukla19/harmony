import Track, { TRACK_SOURCES } from '../models/Track.js';
import { ApiError } from '../utils/ApiError.js';
import { isObjectId } from '../middleware/validate.js';
import { env } from '../config/env.js';
import { fetchVideoDetails } from './youtubeService.js';

const YT_ID = /^[\w-]{11}$/;

function sanitizeYouTubeInput(input = {}) {
  const title = String(input.title || '').trim().slice(0, 300);
  if (!title) throw ApiError.badRequest('YouTube track title is required');
  return {
    title,
    artist: String(input.artist || '').trim().slice(0, 200) || 'Unknown artist',
    coverUrl: String(input.coverUrl || '').slice(0, 500),
    durationSec: Math.max(0, Math.round(Number(input.durationSec) || 0)),
  };
}

/**
 * Returns the shared Track document for a YouTube video, creating it on first use.
 * Metadata is fetched from YouTube when an API key is configured (so clients can't
 * spoof titles); otherwise the client-provided values are used.
 */
export async function ensureYouTubeTrack(input = {}) {
  const youtubeVideoId = String(input.youtubeVideoId || '').trim();
  if (!YT_ID.test(youtubeVideoId)) throw ApiError.badRequest('Invalid youtubeVideoId');

  const filter = { source: TRACK_SOURCES.YOUTUBE, youtubeVideoId };
  const existing = await Track.findOne(filter);
  if (existing) return existing;

  let metadata;
  if (env.youtubeApiKey) {
    metadata = await fetchVideoDetails(youtubeVideoId);
    if (!metadata) throw ApiError.notFound('Video not found or not embeddable');
    metadata = sanitizeYouTubeInput(metadata);
  } else {
    metadata = sanitizeYouTubeInput(input);
  }

  try {
    return await Track.findOneAndUpdate(
      filter,
      { $setOnInsert: metadata },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    if (err.code === 11000) return Track.findOne(filter); // lost an upsert race
    throw err;
  }
}

/**
 * Accepts either { trackId } (any existing track) or { youtube: {...} } (search result)
 * and always returns a Track document. Used by favourites, playlists and history.
 */
export async function resolveTrack(body = {}) {
  if (body.trackId) {
    if (!isObjectId(body.trackId)) throw ApiError.badRequest('Invalid trackId');
    const track = await Track.findById(body.trackId);
    if (!track) throw ApiError.notFound('Track not found');
    return track;
  }
  if (body.youtube?.youtubeVideoId) return ensureYouTubeTrack(body.youtube);
  throw ApiError.badRequest('Provide either trackId or youtube { youtubeVideoId, ... }');
}
