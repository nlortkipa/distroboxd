import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    // Stored lowercased, so lookups and the unique index ignore case.
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    // Null until the email code is verified. Unverified accounts can't log in.
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("users_username_key").on(sql`lower(${table.username})`),
    uniqueIndex("users_email_key").on(table.email),
  ],
);

export const verificationCodes = pgTable(
  "verification_codes",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // SHA-256 of the code. The code itself is only ever in the email.
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("verification_codes_user_id_idx").on(table.userId)],
);

export const sessions = pgTable(
  "sessions",
  {
    // SHA-256 of the session token. The token itself is only in the cookie.
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const releaseModel = pgEnum("release_model", ["rolling", "fixed"]);

export const distros = pgTable("distros", {
  id: uuid("id").primaryKey().defaultRandom(),
  // The URL segment of the distro page: /distros/<slug>.
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  // A key for a built-in logo (see src/components/distro-logo.tsx).
  logo: text("logo").notNull(),
  description: text("description").notNull(),
  // The distro it builds on, such as "Debian", or "Independent".
  base: text("base").notNull(),
  desktopEnvironments: text("desktop_environments").array().notNull(),
  releaseModel: releaseModel("release_model").notNull(),
  website: text("website").notNull(),
  createdAt: createdAt(),
});
