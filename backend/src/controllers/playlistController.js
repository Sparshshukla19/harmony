import Playlist from '../models/Playlist.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolveTrack } from '../services/trackService.js';

const cleanName = (value) => String(value ?? '').trim();

function toDetail(playlist) {
  return {
    _id: playlist._id,
    name: playlist.name,
    description: playlist.description,
    createdAt: playlist.createdAt,
    updatedAt: playlist.updatedAt,
    tracks: playlist.items
      .filter((item) => item.track) // skip tracks that no longer exist
      .map((item) => ({ ...item.track.toJSON(), addedAt: item.addedAt })),
  };
}

// GET /api/playlists
export const listPlaylists = asyncHandler(async (req, res) => {
  const playlists = await Playlist.find({ owner: req.user.id })
    .sort({ updatedAt: -1 })
    .populate({ path: 'items.track', select: 'coverUrl' })
    .lean();

  res.json({
    playlists: playlists.map((p) => {
      const tracks = p.items.map((i) => i.track).filter(Boolean);
      return {
        _id: p._id,
        name: p.name,
        description: p.description,
        trackCount: tracks.length,
        coverUrls: [...new Set(tracks.map((t) => t.coverUrl).filter(Boolean))].slice(0, 4),
        updatedAt: p.updatedAt,
      };
    }),
  });
});

// POST /api/playlists  { name, description? }
export const createPlaylist = asyncHandler(async (req, res) => {
  const name = cleanName(req.body.name);
  if (!name) throw ApiError.badRequest('Playlist name is required');
  const playlist = await Playlist.create({
    owner: req.user.id,
    name,
    description: cleanName(req.body.description),
  });
  res.status(201).json({ playlist: toDetail(playlist) });
});

// GET /api/playlists/:id
export const getPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findOne({ _id: req.params.id, owner: req.user.id }).populate(
    'items.track'
  );
  if (!playlist) throw ApiError.notFound('Playlist not found');
  res.json({ playlist: toDetail(playlist) });
});

// PATCH /api/playlists/:id  { name?, description? }  (rename / edit)
export const updatePlaylist = asyncHandler(async (req, res) => {
  const set = {};
  if (req.body.name !== undefined) {
    set.name = cleanName(req.body.name);
    if (!set.name) throw ApiError.badRequest('Playlist name cannot be empty');
  }
  if (req.body.description !== undefined) set.description = cleanName(req.body.description);
  if (!Object.keys(set).length) throw ApiError.badRequest('Nothing to update');

  const playlist = await Playlist.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { $set: set },
    { new: true, runValidators: true }
  ).populate('items.track');
  if (!playlist) throw ApiError.notFound('Playlist not found');
  res.json({ playlist: toDetail(playlist) });
});

// DELETE /api/playlists/:id
export const deletePlaylist = asyncHandler(async (req, res) => {
  const { deletedCount } = await Playlist.deleteOne({ _id: req.params.id, owner: req.user.id });
  if (!deletedCount) throw ApiError.notFound('Playlist not found');
  res.status(204).end();
});

// POST /api/playlists/:id/tracks  { trackId | youtube: {...} }
export const addTrack = asyncHandler(async (req, res) => {
  const track = await resolveTrack(req.body);

  // The "$ne" guard makes this atomic: a track can appear in a playlist only once.
  const result = await Playlist.updateOne(
    { _id: req.params.id, owner: req.user.id, 'items.track': { $ne: track._id } },
    { $push: { items: { track: track._id, addedAt: new Date() } } }
  );

  if (result.matchedCount === 0) {
    const exists = await Playlist.exists({ _id: req.params.id, owner: req.user.id });
    if (!exists) throw ApiError.notFound('Playlist not found');
    return res.json({ added: false, message: 'Track is already in this playlist', track });
  }
  res.status(201).json({ added: true, track });
});

// DELETE /api/playlists/:id/tracks/:trackId
export const removeTrack = asyncHandler(async (req, res) => {
  const result = await Playlist.updateOne(
    { _id: req.params.id, owner: req.user.id },
    { $pull: { items: { track: req.params.trackId } } }
  );
  if (result.matchedCount === 0) throw ApiError.notFound('Playlist not found');
  res.status(204).end();
});
