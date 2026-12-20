import axios from 'axios';
import { env } from '../config/env.js';
import YouTubeCache from '../models/YouTubeCache.js';
import { ApiError } from '../utils/ApiError.js';
import { parseIsoDuration } from '../utils/iso8601Duration.js';

const http = axios.create({ baseURL: 'https://www.googleapis.com/youtube/v3', timeout: 10_000 });

const normalizeQuery = (q) => q.trim().toLowerCase().replace(/\s+/g, ' ');

// YouTube returns HTML entities in snippets (e.g. "Don&#39;t Stop")
const decodeEntities = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

const cleanArtist = (channelTitle) => decodeEntities(channelTitle).replace(/\s*-\s*Topic$/i, '').trim();

const pickThumbnail = (thumbs = {}) =>
  thumbs.high?.url || thumbs.medium?.url || thumbs.default?.url || '';

function requireApiKey() {
  if (!env.youtubeApiKey) {
    throw new ApiError(503, 'YouTube search is not configured (missing YOUTUBE_API_KEY)');
  }
}

function mapYouTubeError(err) {
  if (err instanceof ApiError) return err;
  const reason = err.response?.data?.error?.errors?.[0]?.reason;
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
    return new ApiError(503, 'YouTube daily quota exceeded. Try again later.');
  }
  if (err.response?.status === 400 || err.response?.status === 403) {
    return new ApiError(502, 'YouTube rejected the request. Check YOUTUBE_API_KEY and API access.');
  }
  return new ApiError(502, 'YouTube request failed');
}

function normalizeVideo(video) {
  return {
    youtubeVideoId: video.id,
    title: decodeEntities(video.snippet?.title),
    artist: cleanArtist(video.snippet?.channelTitle),
    coverUrl: pickThumbnail(video.snippet?.thumbnails),
    durationSec: parseIsoDuration(video.contentDetails?.duration),
  };
}

/**
 * Search YouTube (music category, embeddable only). Cached in MongoDB for 6h.
 * Quota cost on a cache miss: search.list (100 units) + videos.list (1 unit).
 */
export async function searchYouTube(rawQuery) {
  requireApiKey();
  const query = normalizeQuery(rawQuery);

  const cached = await YouTubeCache.findOne({ query }).lean();
  if (cached) return { query, cached: true, results: cached.results };

  let results = [];
  try {
    const { data: searchData } = await http.get('/search', {
      params: {
        key: env.youtubeApiKey,
        part: 'snippet',
        type: 'video',
        videoEmbeddable: 'true',
        videoCategoryId: '10', // Music
        safeSearch: 'moderate',
        maxResults: env.youtubeMaxResults,
        q: query,
      },
    });

    const ids = (searchData.items || []).map((item) => item.id?.videoId).filter(Boolean);
    if (ids.length) {
      const { data: videosData } = await http.get('/videos', {
        params: {
          key: env.youtubeApiKey,
          part: 'snippet,contentDetails,status',
          id: ids.join(','),
        },
      });
      const byId = new Map(
        (videosData.items || [])
          .filter((video) => video.status?.embeddable !== false)
          .map((video) => [video.id, normalizeVideo(video)])
      );
      // videos.list does not guarantee order; keep the search ranking
      results = ids.map((id) => byId.get(id)).filter(Boolean);
    }
  } catch (err) {
    throw mapYouTubeError(err);
  }

  // Don't cache empty results: they may be transient.
  if (results.length) {
    try {
      await YouTubeCache.findOneAndUpdate(
        { query },
        { $set: { results, createdAt: new Date() } },
        { upsert: true }
      );
    } catch (err) {
      // A concurrent identical search may have won the upsert race; the cache is best-effort.
      if (err.code !== 11000) console.warn('YouTube cache write failed:', err.message);
    }
  }

  return { query, cached: false, results };
}

/** Fetch one video's details (1 quota unit). Returns null if not found / not embeddable. */
export async function fetchVideoDetails(videoId) {
  requireApiKey();
  try {
    const { data } = await http.get('/videos', {
      params: { key: env.youtubeApiKey, part: 'snippet,contentDetails,status', id: videoId },
    });
    const video = data.items?.[0];
    if (!video || video.status?.embeddable === false) return null;
    return normalizeVideo(video);
  } catch (err) {
    throw mapYouTubeError(err);
  }
}
