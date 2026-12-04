import { Router } from "express";
import { getAlbums } from "../controllers/album.controller";
import { getAlbumById } from "../controllers/album.controller";
const router = Router();

router.get("/", getAlbums);
router.get("/:id", getAlbumById);

export default router;