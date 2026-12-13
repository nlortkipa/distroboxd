import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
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

// Account details shown on the profile. Kept out of `users` so auth queries
// never load avatar bytes.
export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio").notNull().default(""),
  // The distro on the profile's "Daily driver" card.
  dailyDriverId: uuid("daily_driver_id").references(() => distros.id, {
    onDelete: "set null",
  }),
  // A small square WebP, PNG or JPEG, base64-encoded, served by /api/avatars.
  avatar: text("avatar"),
  avatarType: text("avatar_type"),
  avatarUpdatedAt: timestamp("avatar_updated_at", { withTimezone: true }),
  // A new address waiting for its code (see src/lib/settings.ts).
  pendingEmail: text("pending_email"),
});

/** A distro a user ran, with when and on what. One user can log a distro many times. */
export const logs = pgTable(
  "logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    distroId: uuid("distro_id")
      .notNull()
      .references(() => distros.id, { onDelete: "cascade" }),
    startedOn: date("started_on", { mode: "string" }).notNull(),
    // Null while the user still runs it.
    endedOn: date("ended_on", { mode: "string" }),
    version: text("version").notNull().default(""),
    desktopEnvironment: text("desktop_environment").notNull().default(""),
    hardware: text("hardware").notNull().default(""),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
  },
  (table) => [
    index("logs_user_id_idx").on(table.userId, table.startedOn),
    index("logs_distro_id_idx").on(table.distroId),
  ],
);

/** One rating, with an optional review, per user per distro. */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    distroId: uuid("distro_id")
      .notNull()
      .references(() => distros.id, { onDelete: "cascade" }),
    // Half stars: 1 is ½ star, 10 is five stars.
    rating: integer("rating").notNull(),
    body: text("body").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("reviews_user_distro_key").on(table.userId, table.distroId),
    index("reviews_distro_id_idx").on(table.distroId, table.createdAt),
    index("reviews_created_at_idx").on(table.createdAt),
    check("reviews_rating_range", sql`${table.rating} between 1 and 10`),
  ],
);

export const reviewLikes = pgTable(
  "review_likes",
  {
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.reviewId, table.userId] }),
    index("review_likes_user_id_idx").on(table.userId),
  ],
);

export const reviewComments = pgTable(
  "review_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("review_comments_review_id_idx").on(table.reviewId, table.createdAt),
  ],
);

export const wantToTry = pgTable(
  "want_to_try",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    distroId: uuid("distro_id")
      .notNull()
      .references(() => distros.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.distroId] })],
);

export const lists = pgTable(
  "lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("lists_user_id_idx").on(table.userId)],
);

export const listItems = pgTable(
  "list_items",
  {
    listId: uuid("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    distroId: uuid("distro_id")
      .notNull()
      .references(() => distros.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.listId, table.distroId] })],
);

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followeeId: uuid("followee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followeeId] }),
    index("follows_followee_id_idx").on(table.followeeId),
    check("follows_not_self", sql`${table.followerId} <> ${table.followeeId}`),
  ],
);

export const notificationType = pgEnum("notification_type", [
  "follow",
  "like",
  "comment",
]);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Who it's for.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Who did it.
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationType("type").notNull(),
    reviewId: uuid("review_id").references(() => reviews.id, {
      onDelete: "cascade",
    }),
    commentId: uuid("comment_id").references(() => reviewComments.id, {
      onDelete: "cascade",
    }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    index("notifications_user_id_idx").on(table.userId, table.createdAt),
  ],
);
