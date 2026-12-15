import { Router } from "express";
import { getAdById, getAds } from "../controllers/adControllers";

const router = Router();

router.get("/", getAds);
router.get("/:id", getAdById);

export default router;
