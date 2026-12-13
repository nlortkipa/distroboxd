import { beforeEach, describe, expect, it, vi } from "vitest";

import { findSessionUser } from "@/lib/auth/session";
import { sha256 } from "@/lib/auth/tokens";
import { createSession } from "@/lib/auth/session";
import { type Database, schema } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { createMember } from "@/test/members";
import { findProfile, findSettings } from "./profiles";
import {
  changePassword,
  confirmEmailChange,
  deleteAccount,
  findAvatar,
  requestEmailChange,
  setAvatar,
  updateProfile,
} from "./settings";
import { logIn } from "./auth/accounts";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
const password = "penguins!";

beforeEach(async () => {
  db = await resetDb();
  sendEmail.mockReset();
  tux = await createMember(db, "tux", password);
});

describe("updateProfile", () => {
  it("changes the username, bio and daily driver", async () => {
    expect(
      await updateProfile(db, tux.id, {
        username: " Tux_2 ",
        bio: " Hi ",
        dailyDriver: "nixos",
      }),
    ).toEqual({ ok: true, username: "Tux_2" });
    expect(await findSettings(db, tux.id)).toMatchObject({
      username: "Tux_2",
      bio: "Hi",
      dailyDriver: "nixos",
    });
    await updateProfile(db, tux.id, { username: "Tux_2", dailyDriver: "" });
    expect((await findProfile(db, "tux_2"))?.dailyDriver).toBeNull();
  });

  it("refuses taken and invalid usernames, long bios and unknown distros", async () => {
    await createMember(db, "ada");
    expect(await updateProfile(db, tux.id, { username: "ADA" })).toMatchObject({
      status: 409,
      field: "username",
    });
    expect(await updateProfile(db, tux.id, { username: "a b" })).toMatchObject({
      field: "username",
    });
    expect(
      await updateProfile(db, tux.id, {
        username: "tux",
        bio: "x".repeat(301),
      }),
    ).toMatchObject({ field: "bio" });
    expect(
      await updateProfile(db, tux.id, {
        username: "tux",
        dailyDriver: "windows",
      }),
    ).toMatchObject({ field: "dailyDriver" });
  });
});

describe("setAvatar", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );

  it("stores a small image and removes it again", async () => {
    const now = new Date("2026-06-01T00:00:00Z");
    expect(
      await setAvatar(
        db,
        tux.id,
        { image: `data:image/png;base64,${png.toString("base64")}` },
        now,
      ),
    ).toEqual({ ok: true });
    expect(await findAvatar(db, tux.id)).toEqual({
      bytes: png,
      type: "image/png",
    });
    expect((await findSettings(db, tux.id))?.avatar).toBe(
      `/api/avatars/${tux.id}?v=${now.getTime()}`,
    );
    expect((await findSessionUser(db, tux.token))?.avatar).toBe(
      `/api/avatars/${tux.id}?v=${now.getTime()}`,
    );

    expect(await setAvatar(db, tux.id, { image: null })).toEqual({ ok: true });
    expect(await findAvatar(db, tux.id)).toBeUndefined();
  });

  it.each([
    ["not a data URL", "https://example.org/cat.png"],
    ["SVG", "data:image/svg+xml;base64,PHN2Zz4="],
    [
      "bytes that aren't the declared type",
      `data:image/jpeg;base64,${png.toString("base64")}`,
    ],
    [
      "too large",
      `data:image/png;base64,${Buffer.concat([png, Buffer.alloc(200_001)]).toString("base64")}`,
    ],
  ])("refuses %s", async (_, image) => {
    expect(await setAvatar(db, tux.id, { image })).toMatchObject({
      status: 400,
      field: "image",
    });
  });
});

describe("changePassword", () => {
  it("checks the current password and logs out other sessions", async () => {
    const other = await createSession(db, tux.id);
    expect(
      await changePassword(db, tux.id, {
        currentPassword: "wrong!!!",
        newPassword: "newpass123",
      }),
    ).toMatchObject({ status: 403, field: "currentPassword" });
    expect(
      await changePassword(db, tux.id, {
        currentPassword: password,
        newPassword: "short",
      }),
    ).toMatchObject({ status: 400, field: "newPassword" });

    expect(
      await changePassword(
        db,
        tux.id,
        { currentPassword: password, newPassword: "newpass123" },
        sha256(tux.token),
      ),
    ).toEqual({ ok: true });
    expect(await findSessionUser(db, tux.token)).not.toBeNull();
    expect(await findSessionUser(db, other.token)).toBeNull();
    expect(
      await logIn(db, { identifier: "tux", password: "newpass123" }),
    ).toMatchObject({
      ok: true,
    });
  });
});

describe("email change", () => {
  it("sends a code to the new address and switches once it's entered", async () => {
    expect(
      await requestEmailChange(db, tux.id, {
        email: "New@Example.org",
        password,
      }),
    ).toEqual({ ok: true, email: "new@example.org" });
    expect(sendEmail).toHaveBeenCalledWith(
      "new@example.org",
      expect.any(String),
    );
    expect((await findSettings(db, tux.id))?.pendingEmail).toBe(
      "new@example.org",
    );

    const code = sendEmail.mock.lastCall![1];
    const wrong = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
    expect(await confirmEmailChange(db, tux.id, { code: wrong })).toMatchObject(
      {
        field: "code",
      },
    );
    expect(await confirmEmailChange(db, tux.id, { code })).toEqual({
      ok: true,
      email: "new@example.org",
    });
    expect(await findSettings(db, tux.id)).toMatchObject({
      email: "new@example.org",
      pendingEmail: null,
    });
    expect(await confirmEmailChange(db, tux.id, { code })).toMatchObject({
      field: "code",
    });
  });

  it("refuses a wrong password, the same address, or one that's taken", async () => {
    await createMember(db, "ada");
    expect(
      await requestEmailChange(db, tux.id, {
        email: "x@example.org",
        password: "nope",
      }),
    ).toMatchObject({ field: "password" });
    expect(
      await requestEmailChange(db, tux.id, {
        email: "tux@example.org",
        password,
      }),
    ).toMatchObject({ field: "email" });
    expect(
      await requestEmailChange(db, tux.id, {
        email: "ada@example.org",
        password,
      }),
    ).toMatchObject({ status: 409, field: "email" });
    expect(
      await requestEmailChange(db, tux.id, { email: "bad", password }),
    ).toMatchObject({
      field: "email",
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("refuses a code when no change is waiting", async () => {
    expect(
      await confirmEmailChange(db, tux.id, { code: "123456" }),
    ).toMatchObject({
      field: "code",
    });
  });
});

describe("deleteAccount", () => {
  it("needs the password, then removes the account and its sessions", async () => {
    expect(
      await deleteAccount(db, tux.id, { password: "wrong" }),
    ).toMatchObject({
      status: 403,
    });
    expect(await deleteAccount(db, tux.id, { password })).toEqual({ ok: true });
    expect(await db.select().from(schema.users)).toEqual([]);
    expect(await findSessionUser(db, tux.token)).toBeNull();
  });
});
