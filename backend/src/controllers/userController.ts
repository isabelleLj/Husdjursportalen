import { Request, Response } from "express";
import {
  createSellerProfile,
  getOrLinkUserByAuth0,
  getUserByAuth0Id,
} from "../services/userServices";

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

export const createCurrentSellerProfile = async (
  req: Request,
  res: Response,
) => {
  const auth0Id = req.auth?.payload.sub;

  if (typeof auth0Id !== "string") {
    res.status(401).json({ message: "Invalid access token" });
    return;
  }

  const {
    sellerType,
    displayName,
    companyName,
    organizationNumber,
    businessEmail,
    businessAddress,
  } = req.body ?? {};

  if (
    sellerType !== "PRIVATE" &&
    sellerType !== "BUSINESS"
  ) {
    res.status(400).json({ message: "Invalid seller type" });
    return;
  }

  if (
    typeof displayName !== "string" ||
    !displayName.trim() ||
    displayName.trim().length > 100
  ) {
    res.status(400).json({ message: "Invalid display name" });
    return;
  }

  if (
    sellerType === "BUSINESS" &&
    (typeof companyName !== "string" ||
      !companyName.trim() ||
      companyName.length > 255 ||
      typeof organizationNumber !== "string" ||
      !organizationNumber.trim() ||
      organizationNumber.length > 50)
  ) {
    res.status(400).json({
      message: "Company name and organization number are required",
    });
    return;
  }

  try {
    const sellerProfile = await createSellerProfile(auth0Id, {
      sellerType,
      displayName: displayName.trim(),
      ...(sellerType === "BUSINESS"
        ? {
            companyName: companyName.trim(),
            organizationNumber: organizationNumber.trim(),
            businessEmail:
              typeof businessEmail === "string"
                ? businessEmail.trim()
                : undefined,
            businessAddress:
              typeof businessAddress === "string"
                ? businessAddress.trim()
                : undefined,
          }
        : {}),
    });

    res.status(201).json(sellerProfile);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "Seller profile already exists") {
      res.status(409).json({ message });
      return;
    }

    if (message === "User not found") {
      res.status(404).json({ message });
      return;
    }

    console.error("Error creating seller profile:", error);
    res.status(500).json({ message: "Could not create seller profile" });
  }
};