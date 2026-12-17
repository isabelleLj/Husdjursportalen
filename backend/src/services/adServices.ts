
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "../config/db";

interface AdRow extends RowDataPacket {
  id: number;
  title: string;
  description: string;
  price: string;
  previous_price: string | null;
  condition: string;
  negotiable: number;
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

interface AdImageRow extends RowDataPacket {
  id: number;
  image_url: string;
  sort_order: number;
  is_primary: number;
}

export const getAdById = async (id: number) => {
  const [rows] = await db.execute<AdRow[]>(
    `
      SELECT
        ads.id,
        ads.title,
        ads.description,
        ads.price,
        ads.previous_price,
        ads.condition,
        ads.negotiable,
        categories.name AS category,
        ads.published_at AS publishedAt
      FROM ads
      INNER JOIN categories
        ON ads.category_id = categories.id
      WHERE ads.id = ?
        AND ads.status = 'ACTIVE'
        AND (ads.expires_at IS NULL OR ads.expires_at > NOW())
      LIMIT 1
    `,
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  const [images] = await db.execute<AdImageRow[]>(
    `
      SELECT
        id,
        image_url,
        sort_order,
        is_primary
      FROM ad_images
      WHERE ad_id = ?
      ORDER BY sort_order ASC
    `,
    [id]
  );

  return {
    ...rows[0],
    images,
  };
};



interface CreateAdInput {
  sellerProfileId: number | string;
  categoryId: number;
  title: string;
  description: string;
  price: number;
  condition: "NEW" | "LIKE_NEW" | "GOOD" | "USED" | "WORN";
  negotiable: boolean;
}

export const createAd = async (input: CreateAdInput) => {
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO ads
      (seller_profile_id, category_id, title, description, price, \`condition\`, status, negotiable)
     VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?)`,
    [
      input.sellerProfileId,
      input.categoryId,
      input.title,
      input.description,
      input.price,
      input.condition,
      input.negotiable ? 1 : 0,
    ],
  );

  return { id: result.insertId };
};

interface CategoryRow extends RowDataPacket {
  id: number | string;
  name: string;
}

export const getAllCategories = async () => {
  const [rows] = await db.execute<CategoryRow[]>(
    `SELECT id, name
     FROM categories
     ORDER BY name ASC`,
  );

  return rows;
};

interface SellerAdRow extends RowDataPacket {
  id: number;
  title: string;
  price: string;
  condition: string;
  status: string;
  category: string;
  createdAt: Date;
}

export const getAdsBySellerProfile = async (
  sellerProfileId: number | string,
) => {
  const [rows] = await db.execute<SellerAdRow[]>(
    `SELECT
      ads.id,
      ads.title,
      ads.price,
      ads.\`condition\` AS adCondition,
      ads.status,
      categories.name AS category,
      ads.created_at AS createdAt
    FROM ads
    INNER JOIN categories
      ON ads.category_id = categories.id
    WHERE ads.seller_profile_id = ?
    ORDER BY ads.created_at DESC`,
    [sellerProfileId],
  );

  return rows;
};
