import { Router } from "express";
import {
  getCurrentUser,
  onboardCurrentUser,
} from "../controllers/userController";
import { validateAccessToken } from "../middleware/auth0Middleware";

const router = Router();

router.get("/me", validateAccessToken, getCurrentUser);
router.post("/me", validateAccessToken, onboardCurrentUser);

export default router;