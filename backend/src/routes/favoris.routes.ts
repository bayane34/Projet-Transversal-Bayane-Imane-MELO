import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';

import {
    getFavorisAlbums,
    addFavoriAlbum,
    deleteFavoriAlbum,
    getFavorisMorceaux,
    addFavoriMorceau,
    deleteFavoriMorceau
} from '../controllers/favoris.controller';

const router = Router();

router.use(authenticate);

// Albums favoris
router.get('/albums', getFavorisAlbums);
router.post('/albums/:id', addFavoriAlbum);
router.delete('/albums/:id', deleteFavoriAlbum);

// Morceaux favoris
router.get('/morceaux', getFavorisMorceaux);
router.post('/morceaux/:id', addFavoriMorceau);
router.delete('/morceaux/:id', deleteFavoriMorceau);

export default router;