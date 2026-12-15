import type { Ad } from "../types/ad";

export const getAds = async (): Promise<Ad[]> => {
  const response = await fetch("http://localhost:3000/api/ads");

  if (!response.ok) {
    throw new Error("Could not fetch ads");
  }

  const ads: Ad[] = await response.json();

  return ads;
};