import { Router } from "express";
import { getAdById, getAds, createAd, getCategories, getMyAds } from "../controllers/adControllers";
import { validateAccessToken } from "../middleware/auth0Middleware";

const router = Router();

router.get("/", getAds);
router.get("/categories", getCategories);
router.get("/mine", validateAccessToken, getMyAds);
router.get("/:id", getAdById);
router.post("/", validateAccessToken, createAd);

export default router;
