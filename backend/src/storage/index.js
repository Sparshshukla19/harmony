// The single place that decides which storage backend is active (STORAGE_DRIVER env var).
// The S3 driver is imported lazily so local development doesn't need the AWS SDK loaded.
import { env } from '../config/env.js';
import { localDriver } from './localDriver.js';

export const storage =
  env.storageDriver === 's3' ? (await import('./s3Driver.js')).s3Driver : localDriver;