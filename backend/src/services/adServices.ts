
import { RowDataPacket } from "mysql2";
import { db } from "../config/db";

interface AdRow extends RowDataPacket {
  id: number;
  title: string;
  price: string;
  condition: string;
  category: string;
  image: string | null;
  publishedAt: Date | null;
}

export const getAllAds = async () => {
  const [rows] = await db.execute<AdRow[]>(`
    SELECT
      ads.id,
      ads.title,
      ads.price,
      ads.condition,
      categories.name AS category,
      ad_images.image_url AS image,
      ads.published_at AS publishedAt
    FROM ads
    INNER JOIN categories
      ON ads.category_id = categories.id
    LEFT JOIN ad_images
      ON ads.id = ad_images.ad_id
      AND ad_images.is_primary = 1
    WHERE ads.status = 'ACTIVE'
      AND (ads.expires_at IS NULL OR ads.expires_at > NOW())
    ORDER BY ads.published_at DESC
  `);

  return rows;
};
