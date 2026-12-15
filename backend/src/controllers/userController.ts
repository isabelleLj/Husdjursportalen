import { Request, Response } from "express";
import { getUserByAuth0Id } from "../services/userServices";
import { getOrLinkUserByAuth0 } from "../services/userServices";

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const auth0Id = req.auth?.payload.sub;

    if (typeof auth0Id !== "string") {
      res.status(401).json({ message: "Invalid access token" });
      return;
    }

    const user = await getUserByAuth0Id(auth0Id);

    if (!user) {
      res.status(404).json({ message: "User profile not found" });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching current user:", error);
    res.status(500).json({ message: "Could not fetch current user" });
  }
};

export const onboardCurrentUser = async (req: Request, res: Response) => {
  const accessToken = req.auth?.token;

  if (!accessToken) {
    res.status(401).json({ message: "Missing access token" });
    return;
  }

  try {
    const user = await getOrLinkUserByAuth0(accessToken);

    if (!user) {
      res.status(404).json({ message: "User profile not found" });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Error linking Auth0 user:", error);
    res.status(500).json({ message: "Could not link Auth0 user" });
  }
};