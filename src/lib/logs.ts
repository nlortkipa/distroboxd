import { and, desc, eq } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { isCalendarDate, utcDate } from "@/lib/dates";
import { distroCardColumns, distroIdForSlug } from "@/lib/distros";
import { notFound, problem, readText, type Result } from "@/lib/problem";
import { saveReview } from "@/lib/reviews";
import { removeWantToTry } from "@/lib/want-to-try";

const { distros, logs, profiles } = schema;

type Input = Record<string, unknown>;

export type LogFields = {
  distroId: string;
  startedOn: string;
  endedOn: string | null;
  version: string;
  desktopEnvironment: string;
  hardware: string;
  notes: string;
};

export const logLimits = {
  version: 40,
  desktop: 60,
  hardware: 200,
  notes: 2000,
};

/** Validates a log form. Dates are "YYYY-MM-DD"; a missing end means "still using". */
export async function readLogFields(
  db: Database,
  input: Input,
  now = new Date(),
): Promise<Result<{ fields: LogFields }>> {
  const distroId = await distroIdForSlug(db, input.distro);
  if (!distroId)
    return problem(400, "Choose a distro from the catalog.", "distro");

  const startedOn = input.startedOn;
  if (!isCalendarDate(startedOn)) {
    return problem(400, "Enter the date you started using it.", "startedOn");
  }
  const endedOn =
    input.endedOn === "" || input.endedOn == null ? null : input.endedOn;
  if (endedOn !== null && !isCalendarDate(endedOn)) {
    return problem(
      400,
      "Enter a valid end date, or leave it empty.",
      "endedOn",
    );
  }
  // A day ahead, for people whose local date is ahead of UTC.
  const latest = utcDate(now, 1);
  if (startedOn > latest) {
    return problem(400, "The start date can’t be in the future.", "startedOn");
  }
  if (startedOn < "1991-08-25") {
    return problem(400, "Linux didn’t exist yet on that date.", "startedOn");
  }
  if (endedOn && endedOn > latest) {
    return problem(400, "The end date can’t be in the future.", "endedOn");
  }
  if (endedOn && endedOn < startedOn) {
    return problem(
      400,
      "The end date must be on or after the start date.",
      "endedOn",
    );
  }

  const version = readText(input, "version", {
    label: "Version",
    max: logLimits.version,
  });
  if (!version.ok) return version;
  const desktop = readText(input, "desktopEnvironment", {
    label: "Desktop environment",
    max: logLimits.desktop,
  });
  if (!desktop.ok) return desktop;
  const hardware = readText(input, "hardware", {
    label: "Hardware",
    max: logLimits.hardware,
  });
  if (!hardware.ok) return hardware;
  const notes = readText(input, "notes", {
    label: "Notes",
    max: logLimits.notes,
  });
  if (!notes.ok) return notes;

  return {
    ok: true,
    fields: {
      distroId,
      startedOn,
      endedOn,
      version: version.value,
      desktopEnvironment: desktop.value,
      hardware: hardware.value,
      notes: notes.value,
    },
  };
}

/**
 * Logs a distro. Optionally rates or reviews it in the same step and marks it
 * as the daily driver. Logging a distro takes it off the want-to-try list.
 */
export async function createLog(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ id: string }>> {
  const read = await readLogFields(db, input, now);
  if (!read.ok) return read;
  // Check the optional review before writing anything.
  const rated =
    input.rating !== undefined && input.rating !== null && input.rating !== "";
  if (!rated && typeof input.review === "string" && input.review.trim()) {
    return problem(400, "Add a star rating to post a review.", "rating");
  }
  if (rated) {
    const review = await saveReview(
      db,
      userId,
      { distro: input.distro, rating: input.rating, body: input.review },
      now,
      { dryRun: true },
    );
    if (!review.ok) return review;
  }

  const [log] = await db
    .insert(logs)
    .values({ ...read.fields, userId, createdAt: now })
    .returning({ id: logs.id });
  await removeWantToTry(db, userId, read.fields.distroId);
  if (input.dailyDriver === true) {
    await setDailyDriver(db, userId, read.fields.distroId);
  }
  if (rated) {
    await saveReview(
      db,
      userId,
      { distro: input.distro, rating: input.rating, body: input.review },
      now,
    );
  }
  return { ok: true, id: log.id };
}

export async function updateLog(
  db: Database,
  userId: string,
  id: string,
  input: Input,
  now = new Date(),
): Promise<Result> {
  const read = await readLogFields(db, input, now);
  if (!read.ok) return read;
  const updated = await db
    .update(logs)
    .set(read.fields)
    .where(and(eq(logs.id, id), eq(logs.userId, userId)))
    .returning({ id: logs.id });
  if (updated.length === 0) return notFound("diary entry");
  if (input.dailyDriver === true) {
    await setDailyDriver(db, userId, read.fields.distroId);
  }
  return { ok: true };
}

export async function deleteLog(
  db: Database,
  userId: string,
  id: string,
): Promise<Result> {
  const deleted = await db
    .delete(logs)
    .where(and(eq(logs.id, id), eq(logs.userId, userId)))
    .returning({ id: logs.id });
  return deleted.length ? { ok: true } : notFound("diary entry");
}

export async function setDailyDriver(
  db: Database,
  userId: string,
  distroId: string | null,
) {
  await db
    .insert(profiles)
    .values({ userId, dailyDriverId: distroId })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { dailyDriverId: distroId },
    });
}

export type LogEntry = Awaited<ReturnType<typeof listLogs>>[number];

/** A user's diary, newest first. */
export function listLogs(db: Database, userId: string, limit = 500) {
  return db
    .select({
      id: logs.id,
      startedOn: logs.startedOn,
      endedOn: logs.endedOn,
      version: logs.version,
      desktopEnvironment: logs.desktopEnvironment,
      hardware: logs.hardware,
      notes: logs.notes,
      createdAt: logs.createdAt,
      distro: distroCardColumns,
    })
    .from(logs)
    .innerJoin(distros, eq(distros.id, logs.distroId))
    .where(eq(logs.userId, userId))
    .orderBy(desc(logs.startedOn), desc(logs.createdAt))
    .limit(limit);
}

/** One of the user's own diary entries, for the edit form. */
export async function findOwnLog(db: Database, userId: string, id: string) {
  const [log] = await db
    .select({
      id: logs.id,
      startedOn: logs.startedOn,
      endedOn: logs.endedOn,
      version: logs.version,
      desktopEnvironment: logs.desktopEnvironment,
      hardware: logs.hardware,
      notes: logs.notes,
      distroSlug: distros.slug,
    })
    .from(logs)
    .innerJoin(distros, eq(distros.id, logs.distroId))
    .where(and(eq(logs.id, id), eq(logs.userId, userId)));
  return log;
}
