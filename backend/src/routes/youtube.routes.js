import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { youtubeLimiter } from '../middleware/rateLimit.js';
import { search, resolve } from '../controllers/youtubeController.js';

const router = Router();

router.get('/search', requireAuth, youtubeLimiter, search);
router.post('/resolve', requireAuth, youtubeLimiter, resolve);

export default router;