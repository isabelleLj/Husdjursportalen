

import { Request, Response } from "express";
import { getAllAds, getAdById as getAdByIdService } from "../services/adServices";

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

