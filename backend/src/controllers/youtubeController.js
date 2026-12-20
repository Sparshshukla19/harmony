import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchYouTube } from '../services/youtubeService.js';
import { ensureYouTubeTrack } from '../services/trackService.js';

// GET /api/youtube/search?q=
export const search = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) throw ApiError.badRequest('Query parameter "q" is required');
  if (q.length > 100) throw ApiError.badRequest('Query is too long (max 100 characters)');
  res.json(await searchYouTube(q));
});

// POST /api/youtube/resolve  { youtubeVideoId, title?, artist?, coverUrl?, durationSec? }
// Gets (or creates) the shared Track doc so the client has a _id for favourites/history.
export const resolve = asyncHandler(async (req, res) => {
  const track = await ensureYouTubeTrack(req.body);
  res.json({ track });
});
