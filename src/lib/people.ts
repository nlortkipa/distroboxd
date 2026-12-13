import { sql } from "drizzle-orm";

import { schema } from "@/lib/db";

const { profiles, users } = schema;

/** A user as shown next to their activity: name and picture. */
export type Person = { username: string; avatar: string | null };

/** The URL of a user's avatar, versioned so browsers can cache it forever. */
export function avatarUrl(userId: string, updatedAt: Date | null | undefined) {
  return updatedAt ? `/api/avatars/${userId}?v=${updatedAt.getTime()}` : null;
}

/**
 * Columns for a `Person`, for queries that join `users` and left join
 * `profiles` on `profiles.userId = users.id`.
 */
export const personColumns = {
  personId: users.id,
  username: users.username,
  avatarUpdatedAt: profiles.avatarUpdatedAt,
};

export function toPerson(row: {
  personId: string;
  username: string;
  avatarUpdatedAt: Date | null;
}): Person {
  return {
    username: row.username,
    avatar: avatarUrl(row.personId, row.avatarUpdatedAt),
  };
}

/** Case-insensitive username match. */
export const usernameIs = (username: string) =>
  sql`lower(${users.username}) = ${username.toLowerCase()}`;
