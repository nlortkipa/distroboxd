import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type Database, schema } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import {
  createAccount,
  codeStatus,
  logIn,
  resendCode,
  sendCode,
  verifyEmail,
} from "./accounts";
import { findSessionUser } from "./session";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

const minute = 60_000;
const start = new Date("2026-12-01T12:00:00Z");
const later = (ms: number) => new Date(start.getTime() + ms);
const tux = {
  username: "Tux",
  email: "Tux@Example.org",
  password: "penguins!",
};

/** The code from the most recent email. */
const lastCode = () => sendEmail.mock.lastCall?.[1] ?? "";
const wrong = (code: string) =>
  String((Number(code) + 1) % 1_000_000).padStart(6, "0");

let db: Database;
beforeEach(async () => {
  db = await resetDb();
  sendEmail.mockReset();
});

async function signUp(input = tux, now = start) {
  const result = await createAccount(db, input, now);
  expect(result).toEqual({ ok: true, email: input.email.toLowerCase() });
  return lastCode();
}

describe("createAccount", () => {
  it("stores an unverified user with a hashed password and emails a code", async () => {
    const code = await signUp();
    expect(sendEmail).toHaveBeenCalledWith("tux@example.org", code);

    const [user] = await db.select().from(schema.users);
    expect(user).toMatchObject({
      username: "Tux",
      email: "tux@example.org",
      emailVerifiedAt: null,
    });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);

    const [stored] = await db.select().from(schema.verificationCodes);
    expect(stored.codeHash).not.toContain(code);
    expect(stored.expiresAt).toEqual(later(10 * minute));
  });

  it("rejects invalid fields", async () => {
    expect(
      await createAccount(db, { ...tux, username: "a b" }, start),
    ).toMatchObject({ status: 400, field: "username" });
    expect(
      await createAccount(db, { ...tux, password: 3 }, start),
    ).toMatchObject({ status: 400, field: "password" });
  });

  it("reports a username or email that a verified account uses", async () => {
    await verifyEmail(db, { email: tux.email, code: await signUp() }, start);

    expect(
      await createAccount(
        db,
        { ...tux, username: "TUX", email: "other@example.org" },
        start,
      ),
    ).toMatchObject({
      status: 409,
      field: "username",
      error: "That username is taken.",
    });
    expect(
      await createAccount(db, { ...tux, username: "tux2" }, start),
    ).toMatchObject({
      status: 409,
      field: "email",
      error: "An account with this email already exists.",
    });
  });

  it("lets an unverified sign-up be repeated, keeping the recent code valid", async () => {
    const code = await signUp();
    await signUp({ ...tux, username: "tux_renamed" }, later(10_000));
    // The second sign-up came within the resend cooldown, so no new email.
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const users = await db.select().from(schema.users);
    expect(users.map((user) => user.username)).toEqual(["tux_renamed"]);
    expect(
      await verifyEmail(db, { email: tux.email, code }, later(20_000)),
    ).toMatchObject({ ok: true, username: "tux_renamed" });
  });

  it("won't let someone else replace a pending account's password", async () => {
    const code = await signUp();
    expect(
      await createAccount(
        db,
        { ...tux, username: "mallory", password: "attacker-pw" },
        later(10_000),
      ),
    ).toMatchObject({ status: 409, field: "email", reason: "pending" });
    const [user] = await db.select().from(schema.users);
    expect(user.username).toBe("Tux");

    // The owner's code still activates the owner's own password.
    await verifyEmail(db, { email: tux.email, code }, later(20_000));
    expect(
      await logIn(
        db,
        { identifier: "tux", password: "attacker-pw" },
        later(30_000),
      ),
    ).toMatchObject({ status: 401 });
    expect(
      await logIn(
        db,
        { identifier: "tux", password: tux.password },
        later(30_000),
      ),
    ).toMatchObject({ ok: true });
  });

  it("limits password guesses against a pending account", async () => {
    await signUp();
    const guess = { ...tux, username: "mallory", password: "guess-pw" };
    for (let i = 0; i < 10; i++) {
      expect(await createAccount(db, guess, later(i * 1000))).toMatchObject({
        status: 409,
        reason: "pending",
      });
    }
    // Even the right password must wait now, as must logging in with it.
    expect(await createAccount(db, tux, later(10_000))).toMatchObject({
      status: 429,
      reason: "rate-limited",
      retryAfter: 890,
    });
    expect(
      await logIn(
        db,
        { identifier: tux.email, password: tux.password },
        later(11_000),
      ),
    ).toMatchObject({ status: 429 });
    await signUp(tux, later(15 * minute));
  });

  it("frees a pending email after a day", async () => {
    await signUp();
    await signUp(
      { ...tux, username: "tux2", password: "another-pw" },
      later(25 * 60 * minute),
    );
    const users = await db.select().from(schema.users);
    expect(users.map((user) => user.username)).toEqual(["tux2"]);
  });

  it("fails a quick retry when the first email never went out", async () => {
    sendEmail.mockRejectedValueOnce(new Error("down"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    await createAccount(db, tux, start);
    expect(await createAccount(db, tux, later(10_000))).toMatchObject({
      status: 429,
      reason: "cooldown",
      retryAfter: 50,
    });
  });

  it("holds an unverified username for a day", async () => {
    await signUp();
    const other = { ...tux, email: "other@example.org" };
    expect(await createAccount(db, other, later(60 * minute))).toMatchObject({
      status: 409,
      field: "username",
    });
    await signUp(other, later(25 * 60 * minute));
    const users = await db.select().from(schema.users);
    expect(users.map((user) => user.email)).toEqual(["other@example.org"]);
  });

  it("doesn't keep a code when the email can't be sent", async () => {
    sendEmail.mockRejectedValueOnce(new Error("down"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect(await createAccount(db, tux, start)).toMatchObject({
      status: 502,
      reason: "email-failed",
    });
    expect(await db.select().from(schema.verificationCodes)).toEqual([]);
  });
});

describe("verifyEmail", () => {
  it("verifies the account and starts a session with the right code", async () => {
    const code = await signUp();
    const result = await verifyEmail(
      db,
      { email: "tux@example.org", code },
      later(9 * minute),
    );
    expect(result).toMatchObject({ ok: true, username: "Tux" });
    if (!result.ok) return;

    const [user] = await db.select().from(schema.users);
    expect(user.emailVerifiedAt).toEqual(later(9 * minute));
    expect(await findSessionUser(db, result.token, later(10 * minute))).toEqual(
      { id: user.id, username: "Tux", avatar: null, unread: 0 },
    );
  });

  it("accepts each code only once", async () => {
    const code = await signUp();
    await verifyEmail(db, { email: tux.email, code }, start);
    expect(
      await verifyEmail(db, { email: tux.email, code }, start),
    ).toMatchObject({ status: 409, reason: "verified" });
  });

  it("rejects an expired code", async () => {
    const code = await signUp();
    expect(
      await verifyEmail(db, { email: tux.email, code }, later(10 * minute)),
    ).toMatchObject({ status: 400, field: "code", reason: "expired" });
  });

  it("counts wrong codes and locks the code after five", async () => {
    const code = await signUp();
    for (let left = 4; left >= 0; left--) {
      const result = await verifyEmail(
        db,
        { email: tux.email, code: wrong(code) },
        start,
      );
      expect(result).toMatchObject({
        status: 400,
        reason: left > 0 ? "wrong-code" : "code-locked",
      });
      if (!result.ok && left > 0) expect(result.error).toContain(`${left}`);
    }
    // Even the right code no longer works.
    expect(
      await verifyEmail(db, { email: tux.email, code }, start),
    ).toMatchObject({ status: 429, field: "code", reason: "code-locked" });
  });

  it("can't be raced past the attempt limit", async () => {
    const code = await signUp();
    const guesses = Array.from({ length: 20 }, (_, i) =>
      verifyEmail(
        db,
        { email: tux.email, code: String(i).padStart(6, "0") },
        start,
      ),
    );
    await Promise.all(guesses);
    const [stored] = await db.select().from(schema.verificationCodes);
    expect(stored.attempts).toBe(5);
    if (Number(code) >= 20) {
      expect(
        await verifyEmail(db, { email: tux.email, code }, start),
      ).toMatchObject({ status: 429 });
    }
  });

  it("only accepts the newest code after a resend", async () => {
    const first = await signUp();
    expect(await resendCode(db, { email: tux.email }, later(minute))).toEqual({
      ok: true,
    });
    const second = lastCode();
    if (first !== second) {
      expect(
        await verifyEmail(db, { email: tux.email, code: first }, later(minute)),
      ).toMatchObject({ ok: false });
    }
    expect(
      await verifyEmail(db, { email: tux.email, code: second }, later(minute)),
    ).toMatchObject({ ok: true });
  });

  it("rejects malformed codes and unknown emails", async () => {
    expect(
      await verifyEmail(db, { email: tux.email, code: "12345" }, start),
    ).toMatchObject({ status: 400, field: "code" });
    expect(
      await verifyEmail(db, { email: "nobody@example.org", code: "123456" }),
    ).toMatchObject({ status: 404 });
  });
});

describe("codeStatus", () => {
  it("reports the real wait without using up a send", async () => {
    const wait = (now: Date) =>
      codeStatus(db, { email: "TUX@example.org" }, now);
    expect(await wait(start)).toEqual({
      ok: true,
      retryAfter: 0,
      locked: false,
    });

    await signUp();
    expect(await wait(later(15_000))).toEqual({
      ok: true,
      retryAfter: 45,
      locked: false,
    });
    // Asking again doesn't count as a send or move the cooldown.
    expect(await wait(later(15_000))).toEqual({
      ok: true,
      retryAfter: 45,
      locked: false,
    });
    expect(await wait(later(minute))).toEqual({
      ok: true,
      retryAfter: 0,
      locked: false,
    });

    const [user] = await db.select().from(schema.users);
    for (let i = 1; i <= 4; i++) await sendCode(db, user, later(i * minute));
    // Five codes this hour: the hourly limit outlasts the minute cooldown.
    expect(await wait(later(5 * minute))).toEqual({
      ok: true,
      retryAfter: 55 * 60,
      locked: false,
    });
  });

  it("reports a code locked by wrong guesses until a new one is sent", async () => {
    const code = await signUp();
    const status = (now: Date) =>
      codeStatus(db, { email: tux.email }, now).then((s) => s.ok && s.locked);
    for (let i = 0; i < 5; i++) {
      await verifyEmail(db, { email: tux.email, code: wrong(code) }, start);
    }
    expect(await status(later(1000))).toBe(true);
    // An expired code isn't locked: verifying it says it expired.
    expect(await status(later(11 * minute))).toBe(false);

    const [user] = await db.select().from(schema.users);
    await sendCode(db, user, later(minute));
    expect(await status(later(minute + 1000))).toBe(false);
  });

  it("rejects an invalid email", async () => {
    expect(await codeStatus(db, { email: "nope" }, start)).toMatchObject({
      status: 400,
      field: "email",
    });
  });
});

describe("sendCode limits", () => {
  it("allows one code a minute and five an hour per email", async () => {
    await signUp();
    const [user] = await db.select().from(schema.users);
    expect(await sendCode(db, user, later(30_000))).toMatchObject({
      status: 429,
      reason: "cooldown",
      retryAfter: 30,
    });
    for (let i = 1; i <= 4; i++) {
      expect(await sendCode(db, user, later(i * minute))).toEqual({ ok: true });
    }
    expect(await sendCode(db, user, later(5 * minute))).toMatchObject({
      status: 429,
      reason: "rate-limited",
      error: "Too many codes requested. Try again in 55 minutes.",
    });
    expect(await sendCode(db, user, later(61 * minute))).toEqual({ ok: true });
    expect(sendEmail).toHaveBeenCalledTimes(6);
  });

  it("applies the limits across repeated sign-ups", async () => {
    await signUp();
    await db.delete(schema.users);
    // The new account has no code yet, and the cooldown blocks sending one.
    expect(await createAccount(db, tux, later(minute / 2))).toMatchObject({
      status: 429,
      reason: "cooldown",
      retryAfter: 30,
    });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });
});

describe("logIn", () => {
  async function verifiedTux() {
    const code = await signUp();
    await verifyEmail(db, { email: tux.email, code }, start);
  }

  it.each(["Tux", "tux", "TUX@example.org"])(
    "logs in with %s and the password",
    async (identifier) => {
      await verifiedTux();
      const result = await logIn(
        db,
        { identifier, password: tux.password },
        start,
      );
      expect(result).toMatchObject({ ok: true, username: "Tux" });
    },
  );

  it("rejects a wrong password or unknown account the same way", async () => {
    await verifiedTux();
    const error = {
      status: 401,
      error: "Incorrect username, email or password.",
    };
    expect(
      await logIn(db, { identifier: "tux", password: "penguins?" }, start),
    ).toMatchObject(error);
    expect(
      await logIn(db, { identifier: "tuxedo", password: tux.password }, start),
    ).toMatchObject(error);
  });

  it("sends unverified accounts to verification", async () => {
    await signUp();
    expect(
      await logIn(db, { identifier: "tux", password: tux.password }, start),
    ).toMatchObject({
      status: 403,
      reason: "unverified",
      email: "tux@example.org",
    });
  });

  it("limits attempts per account", async () => {
    await verifiedTux();
    for (let i = 0; i < 10; i++) {
      await logIn(db, { identifier: "tux", password: "nope-nope" }, start);
    }
    expect(
      await logIn(db, { identifier: "TUX", password: tux.password }, start),
    ).toMatchObject({ status: 429, reason: "rate-limited" });
    expect(
      await logIn(
        db,
        { identifier: "tux", password: tux.password },
        later(15 * minute),
      ),
    ).toMatchObject({ ok: true });
  });

  it("ends sessions when they expire or the user is deleted", async () => {
    await verifiedTux();
    const result = await logIn(
      db,
      { identifier: "tux", password: tux.password },
      start,
    );
    if (!result.ok) throw new Error(result.error);
    expect(
      await findSessionUser(db, result.token, result.expiresAt),
    ).toBeNull();
    await db.delete(schema.users).where(eq(schema.users.username, "Tux"));
    expect(await findSessionUser(db, result.token, start)).toBeNull();
  });
});
