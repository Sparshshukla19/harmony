import path from 'node:path';
import { pipeline } from 'node:stream';
import Track, { TRACK_SOURCES } from '../models/Track.js';
import { storage } from '../storage/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const IMAGE_MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/**
 * Parses a single-range header ("bytes=0-1023", "bytes=500-", "bytes=-500").
 * Returns:
 *   null              -> no usable Range header, serve the whole file (200)
 *   'unsatisfiable'   -> well-formed but outside the file (416)
 *   { start, end }    -> inclusive byte range (206)
 * Multi-range requests are ignored (full file is served), which the spec allows.
 */
export function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  if (rawStart === '' && rawEnd === '') return null;

  let start;
  let end;
  if (rawStart === '') {
    // suffix range: last N bytes
    const suffix = Number(rawEnd);
    if (suffix === 0) return 'unsatisfiable';
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1);
  }

  if (start >= size || start > end) return 'unsatisfiable';
  return { start, end };
}

// GET|HEAD /api/tracks/:id/stream
export const streamTrack = asyncHandler(async (req, res) => {
  const track = await Track.findOne({ _id: req.params.id, source: TRACK_SOURCES.UPLOAD }).select(
    '+storageKey'
  );
  if (!track) throw ApiError.notFound('Track not found');

  let size;
  try {
    ({ size } = await storage.stat(track.storageKey));
  } catch {
    throw ApiError.notFound('Audio file is missing from storage');
  }

  const headers = {
    'Content-Type': track.mimeType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=3600',
  };

  const range = parseRange(req.headers.range, size);
  if (range === 'unsatisfiable') {
    res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` });
    return res.end();
  }

  let status = 200;
  let start = 0;
  let end = size - 1;
  if (range) {
    status = 206;
    ({ start, end } = range);
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = size === 0 ? 0 : end - start + 1;

  if (req.method === 'HEAD' || size === 0) {
    res.writeHead(status, headers);
    return res.end();
  }

  // Open the stream BEFORE sending headers: with remote storage this can still fail
  let stream;
  try {
    stream = await storage.createReadStream(track.storageKey, { start, end });
  } catch {
    throw ApiError.notFound('Audio file is missing from storage');
  }

  res.writeHead(status, headers);
  // pipeline() destroys the source if the client disconnects (e.g. seeks away)
  pipeline(stream, res, () => {});
});

// GET /api/tracks/:id/cover  (public so <img src> works without headers)
export const serveCover = asyncHandler(async (req, res) => {
  const track = await Track.findOne({ _id: req.params.id, source: TRACK_SOURCES.UPLOAD }).select(
    '+coverKey'
  );
  if (!track || !track.coverKey) throw ApiError.notFound('Cover not found');

  let size;
  try {
    ({ size } = await storage.stat(track.coverKey));
  } catch {
    throw ApiError.notFound('Cover file is missing from storage');
  }

  const ext = path.extname(track.coverKey).toLowerCase();
  const headers = {
    'Content-Type': IMAGE_MIME_BY_EXT[ext] || 'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'public, max-age=86400',
  };
  if (req.method === 'HEAD') {
    res.writeHead(200, headers);
    return res.end();
  }

  let stream;
  try {
    stream = await storage.createReadStream(track.coverKey);
  } catch {
    throw ApiError.notFound('Cover file is missing from storage');
  }
  res.writeHead(200, headers);
  pipeline(stream, res, () => {});
});