import { Router } from "express";
import {
  getCurrentUser,
  onboardCurrentUser,
  createCurrentSellerProfile,
} from "../controllers/userController";
import { validateAccessToken } from "../middleware/auth0Middleware";


const router = Router();

router.get("/me", validateAccessToken, getCurrentUser);
router.post("/me", validateAccessToken, onboardCurrentUser);
router.post(
  "/me/seller-profile",
  validateAccessToken,
  createCurrentSellerProfile,
);

export default router;