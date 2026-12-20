import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { storage } from './storage/index.js';
import app from './app.js';

async function main() {
  await connectDB();
  await storage.init();

  const server = app.listen(env.port, env.host, () => {
    console.log(`Harmony API listening on http://${env.host}:${env.port}/api`);
    if (!env.youtubeApiKey) {
      console.warn('YOUTUBE_API_KEY is not set: /api/youtube/search will return 503.');
    }
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
