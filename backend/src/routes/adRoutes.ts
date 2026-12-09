import { Router } from "express";
import { getAds } from "../controllers/adControllers";

const router = Router();

router.get("/", getAds);

export default router;