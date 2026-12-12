import { randomUUID, timingSafeEqual } from "node:crypto";

import { and, desc, eq, gt, isNull, lt, ne, or, sql } from "drizzle-orm";

import { type AuthField, validateAuthField } from "@/lib/auth-validation";
import { type Database, schema, uniqueViolation } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  codeCooldownMs,
  codeLifetimeMs,
  loginWindowMs,
  maxCodeAttempts,
  maxCodesPerHour,
  maxLoginAttempts,
  pendingAccountLifetimeMs,
} from "./limits";
import { hashForTiming, hashPassword, verifyPassword } from "./password";
import { createSession } from "./session";
import { generateCode, sha256 } from "./tokens";

const { users, verificationCodes } = schema;

export type Failure = {
  ok: false;
  /** HTTP status for the API response. */
  status: number;
  error: string;
  /** The form field the error belongs to, if any. */
  field?: AuthField | "code";
  reason?:
    | "taken"
    | "invalid"
    | "cooldown"
    | "rate-limited"
    | "unverified"
    | "verified"
    | "wrong-code"
    | "code-locked"
    | "expired"
    | "no-account"
    | "email-failed";
  /** Seconds to wait before trying again. */
  retryAfter?: number;
  /** For an unverified login: where the code goes. */
  email?: string;
};

type Input = Record<string, unknown>;

const fail = (
  status: number,
  error: string,
  extra: Omit<Failure, "ok" | "status" | "error"> = {},
): Failure => ({ ok: false, status, error, ...extra });

function readFields<F extends AuthField>(
  input: Input,
  fields: readonly F[],
): { ok: true; values: Record<F, string> } | Failure {
  const values = {} as Record<F, string>;
  for (const field of fields) {
    const raw = input[field];
    const value = typeof raw === "string" ? raw : "";
    const error = validateAuthField(field, value);
    if (error) return fail(400, error, { field, reason: "invalid" });
    values[field] = field === "password" ? value : value.trim();
  }
  return { ok: true, values };
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const minutes = (seconds: number) => {
  const n = Math.ceil(seconds / 60);
  return `${n} minute${n === 1 ? "" : "s"}`;
};

/**
 * Creates and emails a new code for an unverified account, superseding older
 * codes. Limited per email address, so signing up again can't bypass it.
 */
export async function sendCode(
  db: Database,
  user: { id: string; email: string },
  now = new Date(),
): Promise<{ ok: true } | Failure> {
  const cooldown = await consumeRateLimit(
    db,
    `code-cooldown:${user.email}`,
    1,
    codeCooldownMs,
    now,
  );
  if (!cooldown.allowed) {
    return fail(
      429,
      `Wait ${cooldown.retryAfter} seconds before requesting another code.`,
      { reason: "cooldown", retryAfter: cooldown.retryAfter },
    );
  }
  const hourly = await consumeRateLimit(
    db,
    `code-hourly:${user.email}`,
    maxCodesPerHour,
    60 * 60_000,
    now,
  );
  if (!hourly.allowed) {
    return fail(
      429,
      `Too many codes requested. Try again in ${minutes(hourly.retryAfter)}.`,
      { reason: "rate-limited", retryAfter: hourly.retryAfter },
    );
  }

  const id = randomUUID();
  const code = generateCode();
  await db.insert(verificationCodes).values({
    id,
    userId: user.id,
    codeHash: sha256(`${id}:${code}`),
    expiresAt: new Date(now.getTime() + codeLifetimeMs),
    createdAt: now,
  });
  try {
    await sendVerificationEmail(user.email, code);
  } catch (error) {
    console.error("Couldn’t send the verification email.", error);
    await db.delete(verificationCodes).where(eq(verificationCodes.id, id));
    return fail(502, "We couldn’t send the email. Try again in a minute.", {
      reason: "email-failed",
    });
  }
  // Only the newest code works.
  await db
    .update(verificationCodes)
    .set({ usedAt: now })
    .where(
      and(
        eq(verificationCodes.userId, user.id),
        isNull(verificationCodes.usedAt),
        ne(verificationCodes.id, id),
      ),
    );
  return { ok: true };
}

/**
 * Stores a new, unverified account and emails it a code. Signing up again with
 * the same unverified email updates that account instead.
 */
export async function createAccount(
  db: Database,
  input: Input,
  now = new Date(),
): Promise<{ ok: true; email: string } | Failure> {
  const fields = readFields(input, ["username", "email", "password"] as const);
  if (!fields.ok) return fields;
  const { username, password } = fields.values;
  const email = normalizeEmail(fields.values.email);

  const usernameTaken = fail(409, "That username is taken.", {
    field: "username",
    reason: "taken",
  });
  const emailTaken = fail(409, "An account with this email already exists.", {
    field: "email",
    reason: "taken",
  });

  const matches = await db
    .select()
    .from(users)
    .where(
      or(
        eq(users.email, email),
        eq(sql`lower(${users.username})`, username.toLowerCase()),
      ),
    );
  const sameEmail = matches.find((user) => user.email === email);
  const sameName = matches.find(
    (user) => user.username.toLowerCase() === username.toLowerCase(),
  );
  if (sameEmail?.emailVerifiedAt) return emailTaken;
  if (sameName && sameName.id !== sameEmail?.id) {
    const stale =
      !sameName.emailVerifiedAt &&
      sameName.createdAt.getTime() < now.getTime() - pendingAccountLifetimeMs;
    if (!stale) return usernameTaken;
    await db
      .delete(users)
      .where(and(eq(users.id, sameName.id), isNull(users.emailVerifiedAt)));
  }

  const passwordHash = await hashPassword(password);
  let userId: string;
  try {
    if (sameEmail) {
      userId = sameEmail.id;
      await db
        .update(users)
        .set({ username, passwordHash, createdAt: now })
        .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
    } else {
      const [user] = await db
        .insert(users)
        .values({ username, email, passwordHash, createdAt: now })
        .returning({ id: users.id });
      userId = user.id;
    }
  } catch (error) {
    // Someone else took the name or email between our check and the write.
    const constraint = uniqueViolation(error);
    if (constraint === undefined) throw error;
    return constraint.includes("email") ? emailTaken : usernameTaken;
  }

  const sent = await sendCode(db, { id: userId, email }, now);
  // A code sent in the last minute is still valid, so a quick retry is fine.
  if (!sent.ok && sent.reason !== "cooldown") return sent;
  return { ok: true, email };
}

/** Checks a code, verifies the account and starts a session. */
export async function verifyEmail(
  db: Database,
  input: Input,
  now = new Date(),
): Promise<
  { ok: true; token: string; expiresAt: Date; username: string } | Failure
> {
  const fields = readFields(input, ["email"] as const);
  if (!fields.ok) return fields;
  const email = normalizeEmail(fields.values.email);
  const code = typeof input.code === "string" ? input.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return fail(400, "Enter the 6-digit code from the email.", {
      field: "code",
      reason: "invalid",
    });
  }

  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    return fail(404, "There’s no account waiting for this email.", {
      reason: "no-account",
    });
  }
  if (user.emailVerifiedAt) {
    return fail(409, "This email is already verified. Log in instead.", {
      reason: "verified",
    });
  }

  const expired = fail(400, "This code has expired. Request a new one.", {
    field: "code",
    reason: "expired",
  });
  const tooMany = fail(429, "Too many wrong attempts. Request a new code.", {
    field: "code",
    reason: "code-locked",
  });

  const [latest] = await db
    .select()
    .from(verificationCodes)
    .where(
      and(
        eq(verificationCodes.userId, user.id),
        isNull(verificationCodes.usedAt),
      ),
    )
    .orderBy(desc(verificationCodes.createdAt))
    .limit(1);
  if (!latest || latest.expiresAt <= now) return expired;
  if (latest.attempts >= maxCodeAttempts) return tooMany;

  // Count the attempt before comparing, so parallel guesses can't exceed the limit.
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
  if (!claimed) return tooMany;

  const matches = timingSafeEqual(
    Buffer.from(sha256(`${latest.id}:${code}`)),
    Buffer.from(latest.codeHash),
  );
  if (!matches) {
    const left = maxCodeAttempts - claimed.attempts;
    if (left === 0) {
      return fail(400, "That code is incorrect. Request a new code.", {
        field: "code",
        reason: "code-locked",
      });
    }
    return fail(
      400,
      `That code is incorrect. ${left} attempt${left === 1 ? "" : "s"} left.`,
      { field: "code", reason: "wrong-code" },
    );
  }

  const [used] = await db
    .update(verificationCodes)
    .set({ usedAt: now })
    .where(
      and(
        eq(verificationCodes.id, latest.id),
        isNull(verificationCodes.usedAt),
      ),
    )
    .returning({ id: verificationCodes.id });
  if (!used) return expired;
  await db
    .update(users)
    .set({ emailVerifiedAt: now })
    .where(and(eq(users.id, user.id), isNull(users.emailVerifiedAt)));

  const session = await createSession(db, user.id, now);
  return { ok: true, ...session, username: user.username };
}

/** Emails a new code to an account that isn't verified yet. */
export async function resendCode(
  db: Database,
  input: Input,
  now = new Date(),
): Promise<{ ok: true } | Failure> {
  const fields = readFields(input, ["email"] as const);
  if (!fields.ok) return fields;
  const email = normalizeEmail(fields.values.email);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    return fail(404, "There’s no account waiting for this email.", {
      reason: "no-account",
    });
  }
  if (user.emailVerifiedAt) {
    return fail(409, "This email is already verified. Log in instead.", {
      reason: "verified",
    });
  }
  return sendCode(db, user, now);
}

/** Logs in with a username or email and password. */
export async function logIn(
  db: Database,
  input: Input,
  now = new Date(),
): Promise<
  { ok: true; token: string; expiresAt: Date; username: string } | Failure
> {
  const fields = readFields(input, ["identifier", "password"] as const);
  if (!fields.ok) return fields;
  const identifier = fields.values.identifier.toLowerCase();

  const limit = await consumeRateLimit(
    db,
    `login:${identifier}`,
    maxLoginAttempts,
    loginWindowMs,
    now,
  );
  if (!limit.allowed) {
    return fail(
      429,
      "Too many login attempts. Wait a few minutes and try again.",
      { reason: "rate-limited", retryAfter: limit.retryAfter },
    );
  }

  const [user] = await db
    .select()
    .from(users)
    .where(
      identifier.includes("@")
        ? eq(users.email, identifier)
        : eq(sql`lower(${users.username})`, identifier),
    );
  const valid = await verifyPassword(
    fields.values.password,
    user?.passwordHash ?? (await hashForTiming()),
  );
  if (!user || !valid) {
    return fail(401, "Incorrect username, email or password.", {
      reason: "invalid",
    });
  }
  if (!user.emailVerifiedAt) {
    return fail(403, "Verify your email before logging in.", {
      reason: "unverified",
      email: user.email,
    });
  }

  const session = await createSession(db, user.id, now);
  return { ok: true, ...session, username: user.username };
}
