import { Router } from "express";
import { getArtistes } from "../controllers/artiste.controller";
import { getArtisteById } from "../controllers/artiste.controller";
const router = Router();

router.get("/", getArtistes);
router.get("/:id", getArtisteById);
export default router;