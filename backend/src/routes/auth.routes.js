import { Router } from 'express';
import { signup, login, me, streamToken } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);
router.get('/me', requireAuth, me);
router.post('/stream-token', requireAuth, streamToken);

export default router;