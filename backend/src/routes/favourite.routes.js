import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listFavourites,
  listFavouriteIds,
  toggleFavourite,
} from '../controllers/favouriteController.js';

const router = Router();
router.use(requireAuth);

router.get('/', listFavourites);
router.get('/ids', listFavouriteIds);
router.post('/toggle', toggleFavourite);

export default router;
