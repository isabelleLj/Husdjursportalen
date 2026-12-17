import type { Ad } from "../types/ad";

export const getAds = async (): Promise<Ad[]> => {
  const response = await fetch("http://localhost:3000/api/ads");

  if (!response.ok) {
    throw new Error("Could not fetch ads");
  }

  const ads: Ad[] = await response.json();

  return ads;
};

interface CreateAdInput {
  categoryId: number;
  title: string;
  description: string;
  price: number;
  condition: "NEW" | "LIKE_NEW" | "GOOD" | "USED" | "WORN";
  negotiable: boolean;
}

export const createAd = async (
  input: CreateAdInput,
  accessToken: string,
) => {
  const response = await fetch("http://localhost:3000/api/ads", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Kunde inte skapa annonsen");
  }

  return data;
};
