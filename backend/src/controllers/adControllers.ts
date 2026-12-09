import { Request, Response } from "express";
import { getAllAds } from "../services/adServices";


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