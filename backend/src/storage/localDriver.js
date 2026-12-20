import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

const root = env.uploadDir;

// Keys look like "audio/<uuid>.mp3". Resolve defensively so a bad key can never escape the root.
function resolveKey(key) {
  const absolute = path.resolve(root, key);
  if (!absolute.startsWith(root + path.sep)) throw new Error('Invalid storage key');
  return absolute;
}

/**
 * Storage driver contract (implement the same shape for Cloudinary/S3):
 *   init()                              -> prepare the backend
 *   save(tmpPath, {folder, originalName}) -> { key }
 *   stat(key)                           -> { size }
 *   createReadStream(key, {start, end}) -> Readable
 *   remove(key)                         -> void (idempotent)
 */
export const localDriver = {
  name: 'local',

  async init() {
    await Promise.all(
      ['audio', 'covers', 'tmp'].map((dir) => fsp.mkdir(path.join(root, dir), { recursive: true }))
    );
  },

  async save(tmpPath, { folder, originalName }) {
    const ext = path.extname(originalName || '').toLowerCase();
    const key = `${folder}/${crypto.randomUUID()}${ext}`;
    const destination = resolveKey(key);
    await fsp.mkdir(path.dirname(destination), { recursive: true });
    try {
      await fsp.rename(tmpPath, destination);
    } catch (err) {
      if (err.code !== 'EXDEV') throw err;
      await fsp.copyFile(tmpPath, destination);
      await fsp.unlink(tmpPath);
    }
    return { key };
  },

  async stat(key) {
    const { size } = await fsp.stat(resolveKey(key));
    return { size };
  },

  createReadStream(key, range) {
    return fs.createReadStream(resolveKey(key), range);
  },

  async remove(key) {
    if (!key) return;
    try {
      await fsp.unlink(resolveKey(key));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  },
};
