import { Router } from 'express';
import { requireAuth, requireAuthOrStreamToken, requireRole } from '../middleware/auth.js';
import { uploadTrackFiles } from '../middleware/upload.js';
import { objectIdParam } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import {
  listTracks,
  listMyTracks,
  getTrack,
  createTrack,
  updateTrack,
  deleteTrack,
} from '../controllers/trackController.js';
import { streamTrack, serveCover } from '../controllers/streamController.js';

const router = Router();
router.param('id', objectIdParam);

const creatorOnly = [requireAuth, requireRole(ROLES.CREATOR)];

router.get('/', requireAuth, listTracks);
router.get('/mine', ...creatorOnly, listMyTracks);

// Auth + role checks run BEFORE multer so unauthorized requests never write files.
router.post('/', ...creatorOnly, uploadTrackFiles, createTrack);

router.get('/:id/stream', requireAuthOrStreamToken, streamTrack);
router.get('/:id/cover', serveCover);

router.get('/:id', requireAuth, getTrack);
router.patch('/:id', ...creatorOnly, uploadTrackFiles, updateTrack);
router.delete('/:id', ...creatorOnly, deleteTrack);

export default router;
