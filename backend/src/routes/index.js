import { Router } from 'express';
import authRoutes from './auth.routes.js';
import trackRoutes from './track.routes.js';
import youtubeRoutes from './youtube.routes.js';
import favouriteRoutes from './favourite.routes.js';
import playlistRoutes from './playlist.routes.js';
import historyRoutes from './history.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

router.use('/auth', authRoutes);
router.use('/tracks', trackRoutes);
router.use('/youtube', youtubeRoutes);
router.use('/favourites', favouriteRoutes);
router.use('/playlists', playlistRoutes);
router.use('/history', historyRoutes);

export default router;
