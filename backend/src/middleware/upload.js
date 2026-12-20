import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Files land in uploads/tmp first; the storage driver then moves them to their
// final home. That keeps controllers independent of where files live.
const tmpDir = path.join(env.uploadDir, 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });

const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg']);
const AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
  'audio/ogg',
  'application/ogg',
]);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, tmpDir),
  filename: (_req, file, cb) =>
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === 'audio') {
    if (AUDIO_EXTS.has(ext) && AUDIO_MIMES.has(file.mimetype)) return cb(null, true);
    return cb(ApiError.badRequest('Audio must be an MP3, WAV or OGG file'));
  }
  if (file.fieldname === 'cover') {
    if (IMAGE_EXTS.has(ext) && IMAGE_MIMES.has(file.mimetype)) return cb(null, true);
    return cb(ApiError.badRequest('Cover must be a JPG, PNG or WebP image'));
  }
  return cb(ApiError.badRequest(`Unexpected file field: ${file.fieldname}`));
}

// Multer has one global size limit; the stricter cover limit is enforced in the controller.
export const uploadTrackFiles = multer({
  storage,
  fileFilter,
  limits: { fileSize: Math.max(env.maxAudioBytes, env.maxCoverBytes), files: 2 },
}).fields([
  { name: 'audio', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
]);
