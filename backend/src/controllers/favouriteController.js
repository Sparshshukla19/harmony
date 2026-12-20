import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolveTrack } from '../services/trackService.js';

// GET /api/favourites  -> Liked Songs, most recently liked first
export const listFavourites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('favourites');
  const tracks = [...(user?.favourites || [])].reverse();
  res.json({ tracks });
});

// GET /api/favourites/ids  -> lightweight list for rendering heart icons
export const listFavouriteIds = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('favourites').lean();
  res.json({ ids: (user?.favourites || []).map(String) });
});

// POST /api/favourites/toggle  { trackId | youtube: {...}, liked?: boolean }
// Omit "liked" to flip the current state; pass it for an idempotent like/unlike.
export const toggleFavourite = asyncHandler(async (req, res) => {
  const track = await resolveTrack(req.body);
  const alreadyLiked = Boolean(await User.exists({ _id: req.user.id, favourites: track._id }));
  const shouldLike = typeof req.body.liked === 'boolean' ? req.body.liked : !alreadyLiked;

  if (shouldLike) {
    await User.updateOne({ _id: req.user.id }, { $addToSet: { favourites: track._id } });
  } else {
    await User.updateOne({ _id: req.user.id }, { $pull: { favourites: track._id } });
  }
  res.json({ liked: shouldLike, track });
});
