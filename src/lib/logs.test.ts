import { beforeEach, describe, expect, it, vi } from "vitest";

import { type Database, schema } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { createLog, deleteLog, findOwnLog, listLogs, updateLog } from "./logs";
import { findOwnReview } from "./reviews";
import { setWantToTry, wantsToTry } from "./want-to-try";
import { findDistro } from "./distros";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
let tux: Awaited<ReturnType<typeof createMember>>;
const now = new Date("2026-06-15T12:00:00Z");
const arch = { distro: "arch-linux", startedOn: "2024-01-10" };

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

describe("createLog", () => {
  it("saves a diary entry with its setup", async () => {
    const result = await createLog(
      db,
      tux.id,
      {
        ...arch,
        endedOn: "2025-03-01",
        version: " rolling ",
        desktopEnvironment: "KDE Plasma",
        hardware: "ThinkPad T480",
        notes: "Learned a lot",
      },
      now,
    );
    expect(result).toMatchObject({ ok: true });
    const [entry] = await listLogs(db, tux.id);
    expect(entry).toMatchObject({
      startedOn: "2024-01-10",
      endedOn: "2025-03-01",
      version: "rolling",
      desktopEnvironment: "KDE Plasma",
      hardware: "ThinkPad T480",
      notes: "Learned a lot",
      distro: { slug: "arch-linux", name: "Arch Linux" },
    });
  });

  it.each([
    [{ distro: "windows" }, "distro"],
    [{ startedOn: "2024-02-30" }, "startedOn"],
    [{ startedOn: "2026-06-20" }, "startedOn"],
    [{ startedOn: "1990-01-01" }, "startedOn"],
    [{ endedOn: "2023-12-31" }, "endedOn"],
    [{ endedOn: "2026-07-01" }, "endedOn"],
    [{ endedOn: "soon" }, "endedOn"],
    [{ version: "x".repeat(41) }, "version"],
    [{ notes: 5 }, "notes"],
  ])("rejects %o", async (change, field) => {
    expect(
      await createLog(db, tux.id, { ...arch, ...change }, now),
    ).toMatchObject({
      ok: false,
      status: 400,
      field,
    });
    expect(await listLogs(db, tux.id)).toEqual([]);
  });

  it("allows tomorrow's date for time zones ahead of UTC", async () => {
    expect(
      await createLog(db, tux.id, { ...arch, startedOn: "2026-06-16" }, now),
    ).toMatchObject({ ok: true });
  });

  it("rates and reviews in the same step, replacing an earlier review", async () => {
    await createLog(db, tux.id, { ...arch, rating: 6, review: "Okay" }, now);
    await createLog(db, tux.id, { ...arch, rating: "9", review: "Great" }, now);
    const distro = await findDistro(db, "arch-linux");
    expect(await findOwnReview(db, tux.id, distro!.id)).toMatchObject({
      rating: 9,
      body: "Great",
    });
    expect(await listLogs(db, tux.id)).toHaveLength(2);
  });

  it("checks the rating before writing the log", async () => {
    expect(
      await createLog(db, tux.id, { ...arch, rating: 11 }, now),
    ).toMatchObject({ ok: false, field: "rating" });
    expect(
      await createLog(db, tux.id, { ...arch, review: "No stars" }, now),
    ).toMatchObject({ ok: false, field: "rating" });
    expect(await listLogs(db, tux.id)).toEqual([]);
  });

  it("takes the distro off the want-to-try list and can set the daily driver", async () => {
    await setWantToTry(db, tux.id, { distro: "arch-linux", wanted: true });
    await createLog(db, tux.id, { ...arch, dailyDriver: true }, now);
    const distro = await findDistro(db, "arch-linux");
    expect(await wantsToTry(db, tux.id, distro!.id)).toBe(false);
    const [profile] = await db.select().from(schema.profiles);
    expect(profile.dailyDriverId).toBe(distro!.id);
  });
});

describe("updateLog and deleteLog", () => {
  it("only changes the owner's entries", async () => {
    const ada = await createMember(db, "ada");
    const created = await createLog(db, tux.id, arch, now);
    if (!created.ok) throw new Error(created.error);

    const edit = { distro: "fedora", startedOn: "2024-05-01", endedOn: "" };
    expect(await updateLog(db, ada.id, created.id, edit, now)).toMatchObject({
      status: 404,
    });
    expect(await updateLog(db, tux.id, created.id, edit, now)).toEqual({
      ok: true,
    });
    expect(await findOwnLog(db, tux.id, created.id)).toMatchObject({
      distroSlug: "fedora",
      startedOn: "2024-05-01",
      endedOn: null,
    });

    expect(await deleteLog(db, ada.id, created.id)).toMatchObject({
      status: 404,
    });
    expect(await deleteLog(db, tux.id, created.id)).toEqual({ ok: true });
    expect(await listLogs(db, tux.id)).toEqual([]);
  });

  it("validates edits like new entries", async () => {
    const created = await createLog(db, tux.id, arch, now);
    if (!created.ok) throw new Error(created.error);
    expect(
      await updateLog(db, tux.id, created.id, { ...arch, startedOn: "" }, now),
    ).toMatchObject({ field: "startedOn" });
  });
});

it("lists the diary newest first", async () => {
  await createLog(db, tux.id, { ...arch, startedOn: "2020-01-01" }, now);
  await createLog(
    db,
    tux.id,
    { distro: "fedora", startedOn: "2025-01-01" },
    now,
  );
  expect((await listLogs(db, tux.id)).map((log) => log.distro.slug)).toEqual([
    "fedora",
    "arch-linux",
  ]);
});
