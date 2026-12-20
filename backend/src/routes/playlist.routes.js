import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { objectIdParam } from '../middleware/validate.js';
import {
  listPlaylists,
  createPlaylist,
  getPlaylist,
  updatePlaylist,
  deletePlaylist,
  addTrack,
  removeTrack,
} from '../controllers/playlistController.js';

const router = Router();
router.use(requireAuth);
router.param('id', objectIdParam);
router.param('trackId', objectIdParam);

router.get('/', listPlaylists);
router.post('/', createPlaylist);
router.get('/:id', getPlaylist);
router.patch('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);
router.post('/:id/tracks', addTrack);
router.delete('/:id/tracks/:trackId', removeTrack);

export default router;
