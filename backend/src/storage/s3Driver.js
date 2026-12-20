import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { env } from '../config/env.js';

const { endpoint, region, bucket, accessKeyId, secretAccessKey } = env.s3;

// Works with any S3-compatible service (Cloudflare R2, Backblaze B2, MinIO, AWS S3...).
// The two checksum options stop newer SDK versions from sending extra checksum headers
// that several S3-compatible providers reject.
const client = new S3Client({
  region,
  endpoint,
  forcePathStyle: true,
  credentials: { accessKeyId, secretAccessKey },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

const CONTENT_TYPES = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const isNotFound = (err) =>
  err?.name === 'NotFound' || err?.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404;

/** Same contract as localDriver (see storage/localDriver.js). */
export const s3Driver = {
  name: 's3',

  async init() {
    // Multer still buffers uploads in a local temp dir before they are pushed to the bucket
    await fsp.mkdir(path.join(env.uploadDir, 'tmp'), { recursive: true });
  },

  async save(tmpPath, { folder, originalName }) {
    const ext = path.extname(originalName || '').toLowerCase();
    const key = `${folder}/${crypto.randomUUID()}${ext}`;
    const { size } = await fsp.stat(tmpPath);

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: fs.createReadStream(tmpPath),
        ContentLength: size,
        ContentType: CONTENT_TYPES[ext] || 'application/octet-stream',
      })
    );
    await fsp.unlink(tmpPath).catch(() => {});
    return { key };
  },

  async stat(key) {
    try {
      const out = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return { size: out.ContentLength };
    } catch (err) {
      if (isNotFound(err)) {
        const notFound = new Error('Object not found');
        notFound.code = 'ENOENT';
        throw notFound;
      }
      throw err;
    }
  },

  // Async in this driver: resolves once the bucket has started responding
  async createReadStream(key, range) {
    const out = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ...(range ? { Range: `bytes=${range.start}-${range.end}` } : {}),
      })
    );
    return out.Body;
  },

  async remove(key) {
    if (!key) return;
    try {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch (err) {
      if (!isNotFound(err)) throw err;
    }
  },
};