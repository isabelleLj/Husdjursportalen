import { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "../config/db";

interface AuthenticatedUserRow extends RowDataPacket {
  userId: number | string;
  email: string;
  role: string;
  sellerProfileId: number | string | null;
  sellerType: "PRIVATE" | "BUSINESS" | null;
  displayName: string | null;
}

export const getUserByAuth0Id = async (auth0Id: string) => {
  const [rows] = await db.execute<AuthenticatedUserRow[]>(
    `
      SELECT
        users.id AS userId,
        users.email,
        users.role,
        seller_profiles.id AS sellerProfileId,
        seller_profiles.seller_type AS sellerType,
        seller_profiles.display_name AS displayName
      FROM users
      LEFT JOIN seller_profiles
        ON seller_profiles.user_id = users.id
      WHERE users.auth0_id = ?
      LIMIT 1
    `,
    [auth0Id]
  );

  return rows[0] ?? null;
};

interface Auth0UserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
}

export const getAuth0UserInfo = async (accessToken: string) => {
  const domain = process.env.AUTH0_DOMAIN;

  if (!domain) {
    throw new Error("AUTH0_DOMAIN is not configured");
  }

  const response = await fetch(`https://${domain}/userinfo`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Auth0 user info request failed: ${response.status}`);
  }

  return (await response.json()) as Auth0UserInfo;
};

interface UserIdentityRow extends RowDataPacket {
  id: number | string;
  auth0_id: string | null;
}

export const getOrLinkUserByAuth0 = async (accessToken: string) => {
  const auth0User = await getAuth0UserInfo(accessToken);

  if (!auth0User.email || auth0User.email_verified !== true) {
    throw new Error("A verified Auth0 email is required");
  }

  const [auth0Matches] = await db.execute<UserIdentityRow[]>(
    "SELECT id, auth0_id FROM users WHERE auth0_id = ? LIMIT 1",
    [auth0User.sub]
  );

  if (auth0Matches.length > 0) {
    return getUserByAuth0Id(auth0User.sub);
  }

  const [emailMatches] = await db.execute<UserIdentityRow[]>(
    "SELECT id, auth0_id FROM users WHERE email = ? LIMIT 1",
    [auth0User.email]
  );

  if (emailMatches.length > 0) {
    const existingUser = emailMatches[0];

    if (existingUser.auth0_id !== null) {
      throw new Error("This email is already linked to another Auth0 account");
    }

    await db.execute(
      `UPDATE users
       SET auth0_id = ?, email_verified_at = COALESCE(email_verified_at, NOW())
       WHERE id = ? AND auth0_id IS NULL`,
      [auth0User.sub, existingUser.id]
    );
  } else {
    await db.execute(
      `INSERT INTO users (auth0_id, email, password_hash, email_verified_at)
       VALUES (?, ?, NULL, NOW())`,
      [auth0User.sub, auth0User.email]
    );
  }

  return getUserByAuth0Id(auth0User.sub);
};

export interface CreateSellerProfileInput {
  sellerType: "PRIVATE" | "BUSINESS";
  displayName: string;
  companyName?: string;
  organizationNumber?: string;
  businessEmail?: string;
  businessAddress?: string;
}

interface UserIdRow extends RowDataPacket {
  id: number | string;
}

export const createSellerProfile = async (
  auth0Id: string,
  input: CreateSellerProfileInput,
) => {
  if (!input.displayName.trim()) {
    throw new Error("A display name is required");
  }

  if (
    input.sellerType === "BUSINESS" &&
    (!input.companyName?.trim() || !input.organizationNumber?.trim())
  ) {
    throw new Error("Company name and organization number are required");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [users] = await connection.execute<UserIdRow[]>(
      "SELECT id FROM users WHERE auth0_id = ? FOR UPDATE",
      [auth0Id],
    );

    const user = users[0];

    if (!user) {
      throw new Error("User not found");
    }

    const [existingProfiles] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM seller_profiles WHERE user_id = ? LIMIT 1",
      [user.id],
    );

    if (existingProfiles.length > 0) {
      throw new Error("Seller profile already exists");
    }

    const [sellerProfileResult] =
      await connection.execute<ResultSetHeader>(
        `INSERT INTO seller_profiles (user_id, seller_type, display_name)
         VALUES (?, ?, ?)`,
        [user.id, input.sellerType, input.displayName.trim()],
      );

    if (input.sellerType === "BUSINESS") {
      await connection.execute(
        `INSERT INTO business_details
          (seller_profile_id, company_name, organization_number, business_email, business_address)
         VALUES (?, ?, ?, ?, ?)`,
        [
          sellerProfileResult.insertId,
          input.companyName!.trim(),
          input.organizationNumber!.trim(),
          input.businessEmail?.trim() || null,
          input.businessAddress?.trim() || null,
        ],
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getUserByAuth0Id(auth0Id);
};

