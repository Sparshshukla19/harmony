import mongoose from 'mongoose';
import HistoryEvent from '../models/HistoryEvent.js';
import Track from '../models/Track.js';

// Replaying the same track within this window reuses the last event instead of
// creating a new one (guards against double-fires and rapid skip/back spam).
const DEDUPE_WINDOW_MS = 30_000;

export async function logPlayStart(userId, track) {
  const last = await HistoryEvent.findOne({ userId }).sort({ playedAt: -1 });
  if (
    last &&
    String(last.trackId) === String(track._id) &&
    Date.now() - last.playedAt.getTime() < DEDUPE_WINDOW_MS
  ) {
    return { event: last, deduped: true };
  }
  const event = await HistoryEvent.create({
    userId,
    trackId: track._id,
    source: track.source,
  });
  return { event, deduped: false };
}

export async function updateProgress(userId, eventId, { progressSec, completed }) {
  const set = {};
  const seconds = Number(progressSec);
  if (Number.isFinite(seconds)) set.progressSec = Math.max(0, Math.round(seconds));
  if (typeof completed === 'boolean') set.completed = completed;
  if (!Object.keys(set).length) {
    return HistoryEvent.findOne({ _id: eventId, userId });
  }
  return HistoryEvent.findOneAndUpdate({ _id: eventId, userId }, { $set: set }, { new: true });
}

/** Deduplicated "Recently Played": the latest event per track, newest first. */
export async function getRecentlyPlayed(userId, limit = 20) {
  return HistoryEvent.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $sort: { playedAt: -1 } },
    {
      $group: {
        _id: '$trackId',
        eventId: { $first: '$_id' },
        playedAt: { $first: '$playedAt' },
        progressSec: { $first: '$progressSec' },
        completed: { $first: '$completed' },
      },
    },
    { $sort: { playedAt: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: Track.collection.name,
        let: { id: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { storageKey: 0, coverKey: 0, __v: 0 } },
        ],
        as: 'track',
      },
    },
    { $unwind: '$track' },
    { $project: { _id: 0, eventId: 1, playedAt: 1, progressSec: 1, completed: 1, track: 1 } },
  ]);
}

export async function getHistoryPage(userId, { page, limit }) {
  const [events, total] = await Promise.all([
    HistoryEvent.find({ userId })
      .sort({ playedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('trackId')
      .lean(),
    HistoryEvent.countDocuments({ userId }),
  ]);

  return {
    events: events
      .filter((e) => e.trackId) // drop events whose track was deleted
      .map((e) => ({
        _id: e._id,
        track: e.trackId,
        source: e.source,
        progressSec: e.progressSec,
        completed: e.completed,
        playedAt: e.playedAt,
      })),
    page,
    limit,
    total,
    hasMore: page * limit < total,
  };
}

export function clearHistory(userId) {
  return HistoryEvent.deleteMany({ userId });
}
