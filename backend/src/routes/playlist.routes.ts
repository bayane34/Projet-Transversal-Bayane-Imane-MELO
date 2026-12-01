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

router.use(authenticate);

router.get('/mes-playlists', getMesPlaylists);
router.get('/publiques', getPlaylistsPubliques);
router.get('/:id', getPlaylist);

router.post('/', createPlaylist);
router.put('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);

router.post('/:id/morceaux/:morceau', addMorceau);
router.delete('/:id/morceaux/:morceau', deleteMorceau);
router.put('/:id/ordre', reorderMorceaux);

export default router;