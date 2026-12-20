import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { objectIdParam } from '../middleware/validate.js';
import { logPlay, patchProgress, recent, list, clear } from '../controllers/historyController.js';

const router = Router();
router.use(requireAuth);
router.param('id', objectIdParam);

router.get('/recent', recent);
router.get('/', list);
router.post('/', logPlay);
router.patch('/:id', patchProgress);
router.delete('/', clear);

export default router;
