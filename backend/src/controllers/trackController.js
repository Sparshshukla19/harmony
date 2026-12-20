import fsp from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { parseFile } from 'music-metadata';
import { env } from '../config/env.js';
import Track, { TRACK_SOURCES } from '../models/Track.js';
import User from '../models/User.js';
import Playlist from '../models/Playlist.js';
import HistoryEvent from '../models/HistoryEvent.js';
import { storage } from '../storage/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const AUDIO_MIME_BY_EXT = { '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const unlinkQuiet = (filePath) => fsp.unlink(filePath).catch(() => {});

async function ownedUpload(req, { withKeys = false } = {}) {
  const query = Track.findOne({ _id: req.params.id, source: TRACK_SOURCES.UPLOAD });
  if (withKeys) query.select('+storageKey +coverKey');
  const track = await query;
  if (!track) throw ApiError.notFound('Track not found');
  if (String(track.uploadedBy) !== req.user.id) {
    throw ApiError.forbidden('You can only modify your own uploads');
  }
  return track;
}

// GET /api/tracks?q=&page=&limit=  (all uploaded tracks, for browsing)
export const listTracks = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = { source: TRACK_SOURCES.UPLOAD };

  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { artist: rx }];
  }

  const [tracks, total] = await Promise.all([
    Track.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Track.countDocuments(filter),
  ]);
  res.json({ tracks, page, limit, total, hasMore: page * limit < total });
});

// GET /api/tracks/mine  (creator)
export const listMyTracks = asyncHandler(async (req, res) => {
  const tracks = await Track.find({ source: TRACK_SOURCES.UPLOAD, uploadedBy: req.user.id }).sort({
    createdAt: -1,
  });
  res.json({ tracks });
});

export const getTrack = asyncHandler(async (req, res) => {
  const track = await Track.findById(req.params.id);
  if (!track) throw ApiError.notFound('Track not found');
  res.json({ track });
});

// POST /api/tracks  (creator) multipart: audio, cover?, title, artist
export const createTrack = asyncHandler(async (req, res) => {
  const audio = req.files?.audio?.[0];
  const cover = req.files?.cover?.[0];
  const tmpPaths = [audio, cover].filter(Boolean).map((f) => f.path);
  const savedKeys = [];

  try {
    if (!audio) throw ApiError.badRequest('Audio file is required');
    const title = String(req.body.title || '').trim();
    const artist = String(req.body.artist || '').trim();
    if (!title) throw ApiError.badRequest('Title is required');
    if (!artist) throw ApiError.badRequest('Artist is required');
    if (audio.size > env.maxAudioBytes) throw ApiError.badRequest('Audio file is too large');
    if (cover && cover.size > env.maxCoverBytes) throw ApiError.badRequest('Cover image is too large');

    let durationSec = 0;
    try {
      const metadata = await parseFile(audio.path, { duration: true });
      durationSec = Math.round(metadata.format.duration || 0);
    } catch {
      throw ApiError.badRequest('Could not read the audio file. Is it a valid MP3/WAV/OGG?');
    }

    const _id = new mongoose.Types.ObjectId();

    const { key: storageKey } = await storage.save(audio.path, {
      folder: 'audio',
      originalName: audio.originalname,
    });
    savedKeys.push(storageKey);

    let coverKey = '';
    if (cover) {
      ({ key: coverKey } = await storage.save(cover.path, {
        folder: 'covers',
        originalName: cover.originalname,
      }));
      savedKeys.push(coverKey);
    }

    const track = await Track.create({
      _id,
      source: TRACK_SOURCES.UPLOAD,
      title,
      artist,
      durationSec,
      coverUrl: cover ? `/api/tracks/${_id}/cover` : '',
      audioUrl: `/api/tracks/${_id}/stream`,
      storageKey,
      coverKey,
      mimeType: AUDIO_MIME_BY_EXT[path.extname(audio.originalname).toLowerCase()] || audio.mimetype,
      fileSize: audio.size,
      uploadedBy: req.user.id,
    });

    res.status(201).json({ track });
  } catch (err) {
    await Promise.all(savedKeys.map((key) => storage.remove(key).catch(() => {})));
    throw err;
  } finally {
    await Promise.all(tmpPaths.map(unlinkQuiet)); // no-op for files already moved
  }
});

// PATCH /api/tracks/:id  (creator, owner) multipart: title?, artist?, cover?
export const updateTrack = asyncHandler(async (req, res) => {
  const cover = req.files?.cover?.[0];
  const tmpPaths = [req.files?.audio?.[0], cover].filter(Boolean).map((f) => f.path);
  let newCoverKey = null;

  try {
    if (req.files?.audio?.length) {
      throw ApiError.badRequest('Audio cannot be replaced. Upload a new track instead.');
    }
    const track = await ownedUpload(req, { withKeys: true });

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) throw ApiError.badRequest('Title cannot be empty');
      track.title = title;
    }
    if (req.body.artist !== undefined) {
      const artist = String(req.body.artist).trim();
      if (!artist) throw ApiError.badRequest('Artist cannot be empty');
      track.artist = artist;
    }

    let oldCoverKey = '';
    if (cover) {
      if (cover.size > env.maxCoverBytes) throw ApiError.badRequest('Cover image is too large');
      ({ key: newCoverKey } = await storage.save(cover.path, {
        folder: 'covers',
        originalName: cover.originalname,
      }));
      oldCoverKey = track.coverKey;
      track.coverKey = newCoverKey;
      // ?v= busts the browser's 1-day cover cache
      track.coverUrl = `/api/tracks/${track._id}/cover?v=${Date.now()}`;
    }

    await track.save();
    if (oldCoverKey) await storage.remove(oldCoverKey).catch(() => {});
    res.json({ track });
  } catch (err) {
    if (newCoverKey) await storage.remove(newCoverKey).catch(() => {});
    throw err;
  } finally {
    await Promise.all(tmpPaths.map(unlinkQuiet));
  }
});

// DELETE /api/tracks/:id  (creator, owner)
export const deleteTrack = asyncHandler(async (req, res) => {
  const track = await ownedUpload(req, { withKeys: true });
  const { _id, storageKey, coverKey } = track;

  await track.deleteOne();

  // Remove dangling references everywhere the track could appear
  await Promise.all([
    User.updateMany({ favourites: _id }, { $pull: { favourites: _id } }),
    Playlist.updateMany({ 'items.track': _id }, { $pull: { items: { track: _id } } }),
    HistoryEvent.deleteMany({ trackId: _id }),
    storage.remove(storageKey).catch(() => {}),
    storage.remove(coverKey).catch(() => {}),
  ]);

  res.status(204).end();
});
