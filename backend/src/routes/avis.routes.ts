import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';

import {
  getAvisAlbum,
  getStatsAlbum,
  getMesAvis,
  addAvis,
  updateAvis,
  deleteAvis
} from '../controllers/avis.controller';

const router = Router();

router.get('/album/:id/stats', getStatsAlbum);
router.get('/album/:id', getAvisAlbum);

router.get('/mes-avis', authenticate, getMesAvis);
router.post('/album/:id', authenticate, addAvis);
router.put('/:id', authenticate, updateAvis);
router.delete('/:id', authenticate, deleteAvis);

export default router;