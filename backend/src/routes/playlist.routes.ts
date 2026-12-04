import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';

import {
  getMesPlaylists,
  getPlaylist,
  createPlaylist,
  updatePlaylist,
  deletePlaylist,
  addMorceau,
  deleteMorceau,
  getPlaylistsPubliques,
  reorderMorceaux
} from '../controllers/playlist.controller';


const router = Router();

router.get('/publiques', getPlaylistsPubliques);

router.get('/mes-playlists', authenticate, getMesPlaylists);
router.get('/:id', (req, res, next) => req.headers.authorization ? authenticate(req, res, next) : next(), getPlaylist);

router.use(authenticate);
router.post('/', createPlaylist);
router.put('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);

router.post('/:id/morceaux/:morceau', addMorceau);
router.delete('/:id/morceaux/:morceau', deleteMorceau);
router.put('/:id/ordre', reorderMorceaux);

export default router;