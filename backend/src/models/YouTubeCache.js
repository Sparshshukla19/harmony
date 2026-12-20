import mongoose from 'mongoose';

const { Schema } = mongoose;

export const YOUTUBE_CACHE_TTL_SECONDS = 6 * 60 * 60; // 6 hours

const cachedResultSchema = new Schema(
  {
    youtubeVideoId: { type: String, required: true },
    title: { type: String, required: true },
    artist: { type: String, default: '' }, // channelTitle
    coverUrl: { type: String, default: '' },
    durationSec: { type: Number, default: 0 },
  },
  { _id: false }
);

const youtubeCacheSchema = new Schema(
  {
    // Normalized query: trimmed, lowercased, whitespace-collapsed
    query: { type: String, required: true, unique: true, trim: true },
    results: { type: [cachedResultSchema], default: [] },
    // TTL index: MongoDB deletes the doc ~6h after createdAt
    createdAt: { type: Date, default: Date.now, expires: YOUTUBE_CACHE_TTL_SECONDS },
  },
  { versionKey: false }
);

export default mongoose.model('YouTubeCache', youtubeCacheSchema);
