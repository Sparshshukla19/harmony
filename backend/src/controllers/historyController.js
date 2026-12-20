import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolveTrack } from '../services/trackService.js';
import {
  logPlayStart,
  updateProgress,
  getRecentlyPlayed,
  getHistoryPage,
  clearHistory,
} from '../services/historyService.js';

// POST /api/history  { trackId | youtube: {...} }  -> log a play start
export const logPlay = asyncHandler(async (req, res) => {
  const track = await resolveTrack(req.body);
  const { event, deduped } = await logPlayStart(req.user.id, track);
  res.status(deduped ? 200 : 201).json({ event, track, deduped });
});

// PATCH /api/history/:id  { progressSec?, completed? }  -> on pause / track change
export const patchProgress = asyncHandler(async (req, res) => {
  const event = await updateProgress(req.user.id, req.params.id, req.body);
  if (!event) throw ApiError.notFound('History event not found');
  res.json({ event });
});

// GET /api/history/recent?limit=
export const recent = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  res.json({ items: await getRecentlyPlayed(req.user.id, limit) });
});

// GET /api/history?page=&limit=
export const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
  res.json(await getHistoryPage(req.user.id, { page, limit }));
});

// DELETE /api/history
export const clear = asyncHandler(async (req, res) => {
  await clearHistory(req.user.id);
  res.status(204).end();
});
