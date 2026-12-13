import { timingSafeEqual } from "node:crypto";

import { and, desc, eq, gt, isNull, lt, ne, sql } from "drizzle-orm";

import { sendCode } from "@/lib/auth/accounts";
import { maxCodeAttempts } from "@/lib/auth/limits";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { sha256 } from "@/lib/auth/tokens";
import { validateAuthField } from "@/lib/auth-validation";
import { type Database, schema, uniqueViolation } from "@/lib/db";
import { distroIdForSlug } from "@/lib/distros";
import { setDailyDriver } from "@/lib/logs";
import { problem, readText, type Result } from "@/lib/problem";

const { profiles, sessions, users, verificationCodes } = schema;

type Input = Record<string, unknown>;

export const bioMaxLength = 300;
/** Avatars are resized in the browser; this caps what the server stores. */
export const avatarMaxBytes = 200_000;

async function checkPassword(
  db: Database,
  userId: string,
  password: unknown,
  field: string,
) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return problem(404, "Your account no longer exists.");
  if (typeof password !== "string" || !password) {
    return problem(400, "Enter your current password.", field);
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    return problem(403, "That password is incorrect.", field);
  }
  return { ok: true as const, user };
}

/** Changes the username, bio and daily driver shown on the profile. */
export async function updateProfile(
  db: Database,
  userId: string,
  input: Input,
): Promise<Result<{ username: string }>> {
  const username =
    typeof input.username === "string" ? input.username.trim() : "";
  const usernameError = validateAuthField("username", username);
  if (usernameError) return problem(400, usernameError, "username");
  const bio = readText(input, "bio", { label: "Bio", max: bioMaxLength });
  if (!bio.ok) return bio;
  let dailyDriverId: string | null = null;
  if (input.dailyDriver) {
    dailyDriverId = (await distroIdForSlug(db, input.dailyDriver)) ?? null;
    if (!dailyDriverId)
      return problem(400, "Choose a distro from the catalog.", "dailyDriver");
  }

  try {
    const updated = await db
      .update(users)
      .set({ username })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    if (!updated.length) return problem(404, "Your account no longer exists.");
  } catch (error) {
    if (uniqueViolation(error) === undefined) throw error;
    return problem(409, "That username is taken.", "username");
  }
  await db
    .insert(profiles)
    .values({ userId, bio: bio.value, dailyDriverId })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { bio: bio.value, dailyDriverId },
    });
  return { ok: true, username };
}

export { setDailyDriver };

const imageSignatures: Record<string, (bytes: Buffer) => boolean> = {
  "image/png": (b) =>
    b
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) =>
    b.subarray(0, 4).toString("latin1") === "RIFF" &&
    b.subarray(8, 12).toString("latin1") === "WEBP",
};

/** Sets the avatar from a `data:` URL (PNG, JPEG or WebP), or removes it with `null`. */
export async function setAvatar(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
): Promise<Result> {
  if (input.image === null) {
    await db
      .insert(profiles)
      .values({ userId })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: { avatar: null, avatarType: null, avatarUpdatedAt: null },
      });
    return { ok: true };
  }
  const match =
    typeof input.image === "string"
      ? /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
          input.image,
        )
      : null;
  if (!match) return problem(400, "Choose a PNG, JPEG or WebP image.", "image");
  const [, type, base64] = match;
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > avatarMaxBytes) {
    return problem(
      400,
      "That image is too large. Choose a smaller one.",
      "image",
    );
  }
  if (!imageSignatures[type](bytes))
    return problem(400, "That file isn’t a valid image.", "image");
  await db
    .insert(profiles)
    .values({ userId, avatar: base64, avatarType: type, avatarUpdatedAt: now })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { avatar: base64, avatarType: type, avatarUpdatedAt: now },
    });
  return { ok: true };
}

export async function findAvatar(db: Database, userId: string) {
  const [row] = await db
    .select({ avatar: profiles.avatar, type: profiles.avatarType })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!row?.avatar || !row.type) return undefined;
  return { bytes: Buffer.from(row.avatar, "base64"), type: row.type };
}

/** Changes the password and ends every other session. */
export async function changePassword(
  db: Database,
  userId: string,
  input: Input,
  currentSessionId?: string,
): Promise<Result> {
  const check = await checkPassword(
    db,
    userId,
    input.currentPassword,
    "currentPassword",
  );
  if (!check.ok) return check;
  const next = typeof input.newPassword === "string" ? input.newPassword : "";
  const error = validateAuthField("password", next);
  if (error) return problem(400, error, "newPassword");
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(users.id, userId));
  await db
    .delete(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        currentSessionId ? ne(sessions.id, currentSessionId) : undefined,
      ),
    );
  return { ok: true };
}

/** Emails a code to a new address. The email changes once `confirmEmailChange` gets the code. */
export async function requestEmailChange(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ email: string }>> {
  const raw = typeof input.email === "string" ? input.email : "";
  const error = validateAuthField("email", raw);
  if (error) return problem(400, error, "email");
  const email = raw.trim().toLowerCase();
  const check = await checkPassword(db, userId, input.password, "password");
  if (!check.ok) return check;
  if (email === check.user.email)
    return problem(400, "That’s already your email.", "email");
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));
  if (taken)
    return problem(409, "An account with this email already exists.", "email");

  await db
    .insert(profiles)
    .values({ userId, pendingEmail: email })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { pendingEmail: email },
    });
  const sent = await sendCode(db, { id: userId, email }, now);
  if (!sent.ok) return sent;
  return { ok: true, email };
}

/** Checks the code sent to the new address and switches the account to it. */
export async function confirmEmailChange(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ email: string }>> {
  const code = typeof input.code === "string" ? input.code.trim() : "";
  if (!/^\d{6}$/.test(code))
    return problem(400, "Enter the 6-digit code from the email.", "code");
  const [profile] = await db
    .select({ pendingEmail: profiles.pendingEmail })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!profile?.pendingEmail)
    return problem(400, "There’s no email change waiting for a code.", "code");

  const [latest] = await db
    .select()
    .from(verificationCodes)
    .where(
      and(
        eq(verificationCodes.userId, userId),
        isNull(verificationCodes.usedAt),
      ),
    )
    .orderBy(desc(verificationCodes.createdAt))
    .limit(1);
  if (!latest || latest.expiresAt <= now) {
    return problem(400, "This code has expired. Request a new one.", "code");
  }
  const [claimed] = await db
    .update(verificationCodes)
    .set({ attempts: sql`${verificationCodes.attempts} + 1` })
    .where(
      and(
        eq(verificationCodes.id, latest.id),
        isNull(verificationCodes.usedAt),
        gt(verificationCodes.expiresAt, now),
        lt(verificationCodes.attempts, maxCodeAttempts),
      ),
    )
    .returning({ attempts: verificationCodes.attempts });
  if (!claimed)
    return problem(429, "Too many wrong attempts. Request a new code.", "code");
  const matches = timingSafeEqual(
    Buffer.from(sha256(`${latest.id}:${code}`)),
    Buffer.from(latest.codeHash),
  );
  if (!matches) return problem(400, "That code is incorrect.", "code");

  // Use up the code and switch the email in one statement.
  const at = sql`${now.toISOString()}::timestamptz`;
  try {
    const result = (await db.execute(sql`
      with used as (
        update ${verificationCodes} set used_at = ${at}
        where id = ${latest.id} and used_at is null
        returning user_id
      )
      update ${users} set email = ${profile.pendingEmail}
      from used
      where ${users.id} = used.user_id
      returning ${users.id}
    `)) as unknown as { rows: unknown[] };
    if (result.rows.length === 0) {
      return problem(400, "This code has expired. Request a new one.", "code");
    }
  } catch (error) {
    if (uniqueViolation(error) === undefined) throw error;
    return problem(409, "An account with this email already exists.", "code");
  }
  await db
    .update(profiles)
    .set({ pendingEmail: null })
    .where(eq(profiles.userId, userId));
  return { ok: true, email: profile.pendingEmail };
}

/** Deletes the account and everything in it, after checking the password. */
export async function deleteAccount(
  db: Database,
  userId: string,
  input: Input,
): Promise<Result> {
  const check = await checkPassword(db, userId, input.password, "password");
  if (!check.ok) return check;
  await db.delete(users).where(eq(users.id, userId));
  return { ok: true };
}
