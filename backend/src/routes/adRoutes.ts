import { Router } from "express";
import { getAdById, getAds, createAd } from "../controllers/adControllers";
import { validateAccessToken } from "../middleware/auth0Middleware";

const router = Router();

router.get("/", getAds);
router.get("/:id", getAdById);
router.post("/", validateAccessToken, createAd);

export default router;
