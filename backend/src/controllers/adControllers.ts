

import { Request, Response } from "express";
import { getAllAds, getAdById as getAdByIdService, createAd as createAdService, getAllCategories, getAdsBySellerProfile } from "../services/adServices";
import { getUserByAuth0Id } from "../services/userServices";

export const createAd = async (req: Request, res: Response) => {
  const auth0Id = req.auth?.payload.sub;

  if (typeof auth0Id !== "string") {
    res.status(401).json({ message: "Invalid access token" });
    return;
  }

  try {
    const user = await getUserByAuth0Id(auth0Id);

    if (!user) {
      res.status(404).json({ message: "User profile not found" });
      return;
    }

    if (!user.sellerProfileId) {
      res.status(400).json({ message: "Create a seller profile first" });
      return;
    }

    const { categoryId, title, description, price, condition, negotiable } =
  req.body ?? {};

const validConditions = ["NEW", "LIKE_NEW", "GOOD", "USED", "WORN"];

if (
  !Number.isInteger(Number(categoryId)) ||
  Number(categoryId) <= 0 ||
  typeof title !== "string" ||
  !title.trim() ||
  title.trim().length > 150 ||
  typeof description !== "string" ||
  !description.trim() ||
  typeof price !== "number" ||
  !Number.isFinite(price) ||
  price < 0 ||
  typeof condition !== "string" ||
  !validConditions.includes(condition) ||
  (negotiable !== undefined && typeof negotiable !== "boolean")
) {
  res.status(400).json({ message: "Invalid ad details" });
  return;
}
    
  const ad = await createAdService({
  sellerProfileId: user.sellerProfileId,
  categoryId: Number(categoryId),
  title: title.trim(),
  description: description.trim(),
  price,
  condition: condition as
    | "NEW"
    | "LIKE_NEW"
    | "GOOD"
    | "USED"
    | "WORN",
  negotiable: negotiable ?? false,
});

res.status(201).json(ad);
  } catch (error) {
    console.error("Error preparing ad creation:", error);
    res.status(500).json({ message: "Could not prepare ad creation" });
  }
};

export const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await getAllCategories();
    res.status(200).json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Could not fetch categories" });
  }
};

export const getMyAds = async (req: Request, res: Response) => {
  const auth0Id = req.auth?.payload.sub;

  if (typeof auth0Id !== "string") {
    res.status(401).json({ message: "Invalid access token" });
    return;
  }

  try {
    const user = await getUserByAuth0Id(auth0Id);

    if (!user) {
      res.status(404).json({ message: "User profile not found" });
      return;
    }

    if (!user.sellerProfileId) {
      res.status(400).json({ message: "Create a seller profile first" });
      return;
    }

    const ads = await getAdsBySellerProfile(user.sellerProfileId);
    res.status(200).json(ads);
  } catch (error) {
    console.error("Error fetching seller ads:", error);
    res.status(500).json({ message: "Could not fetch your ads" });
  }
};

export const getAds = async (req: Request, res: Response) => {
  try {
    const ads = await getAllAds();

    res.status(200).json(ads);
  } catch (error) {
    console.error("Error fetching ads:", error);

    res.status(500).json({
      message: "Could not fetch ads",
    });
  }
};

export const getAdById = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid ad ID",
      });
      return;
    }

    const ad = await getAdByIdService(id);

    if (!ad) {
      res.status(404).json({
        message: "Ad not found",
      });
      return;
    }

    res.status(200).json(ad);
  } catch (error) {
    console.error("Error fetching ad:", error);

    res.status(500).json({
      message: "Could not fetch ad",
    });
  }
};

