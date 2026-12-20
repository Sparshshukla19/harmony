import 'dotenv/config';
import path from 'node:path';

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  console.error('Copy backend/.env.example to backend/.env and fill it in.');
  process.exit(1);
}

const positiveNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const storageDriver = (process.env.STORAGE_DRIVER || 'local').toLowerCase();

if (!['local', 's3'].includes(storageDriver)) {
  console.error(`STORAGE_DRIVER must be "local" or "s3" (got "${storageDriver}")`);
  process.exit(1);
}

if (storageDriver === 's3') {
  const s3Required = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'];
  const s3Missing = s3Required.filter((key) => !process.env[key]);
  if (s3Missing.length) {
    console.error(`STORAGE_DRIVER=s3 requires: ${s3Missing.join(', ')}`);
    process.exit(1);
  }
}

if (isProd && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

export const env = Object.freeze({
  nodeEnv,
  isProd,
  port: positiveNumber(process.env.PORT, 5000),
  host: process.env.HOST || '0.0.0.0',
  trustProxy: Number(process.env.TRUST_PROXY ?? (isProd ? 1 : 0)) || 0,

  mongoUri: process.env.MONGODB_URI,

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  creatorInviteCode: process.env.CREATOR_INVITE_CODE || '',

  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),

  storageDriver,
  uploadDir: path.resolve(process.env.UPLOAD_DIR || './uploads'),
  maxAudioBytes: positiveNumber(process.env.MAX_AUDIO_SIZE_MB, 50) * 1024 * 1024,
  maxCoverBytes: positiveNumber(process.env.MAX_COVER_SIZE_MB, 5) * 1024 * 1024,

  s3: Object.freeze({
    endpoint: process.env.S3_ENDPOINT || '',
    region: process.env.S3_REGION || 'auto',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  }),

  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
  youtubeMaxResults: Math.min(positiveNumber(process.env.YOUTUBE_SEARCH_MAX_RESULTS, 20), 50),
});