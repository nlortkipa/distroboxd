// CI check for pull requests: node scripts/check-migrations.mts <base-ref>
//
// 1. Migrations already on the base branch must be unchanged: they have run in
//    production.
// 2. New migrations must come after every migration on the base branch.
//    Drizzle only applies migrations newer than the last one it ran, so an
//    older one merged later would be silently skipped in production. This
//    happens when two PRs add migrations at the same time.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

type Journal = { entries: { idx: number; when: number; tag: string }[] };

const baseRef = process.argv[2];
if (!baseRef) {
  console.error("Usage: node scripts/check-migrations.mts <base-ref>");
  process.exit(2);
}

const JOURNAL = "drizzle/meta/_journal.json";

function git(...args: string[]) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

let base: Journal;
try {
  base = JSON.parse(git("show", `${baseRef}:${JOURNAL}`));
} catch {
  console.log(`${baseRef} has no migrations yet; nothing to compare.`);
  process.exit(0);
}
const head: Journal = JSON.parse(readFileSync(JOURNAL, "utf8"));

const errors: string[] = [];

const edited = git(
  "diff", "--name-only", "--diff-filter=MDR", `${baseRef}...HEAD`, "--",
  "drizzle/*.sql", "drizzle/meta/*_snapshot.json",
).trim();
if (edited) {
  errors.push(
    `These migrations are already on ${baseRef} and have run in production, so they can't change:\n` +
      edited.split("\n").map((f) => `  ${f}`).join("\n") +
      "\nUndo those edits and add a new migration instead.",
  );
}

base.entries.forEach((entry, i) => {
  const same = head.entries[i];
  if (!same || same.tag !== entry.tag || same.when !== entry.when) {
    errors.push(`${JOURNAL} must keep ${baseRef}'s entries unchanged and in order; entry ${i} (${entry.tag}) differs.`);
  }
});

const latestOnBase = Math.max(0, ...base.entries.map((e) => e.when));
const added = head.entries.slice(base.entries.length);
const stale = added.filter((e) => e.when <= latestOnBase);
if (stale.length > 0) {
  errors.push(
    `These migrations are older than the newest one on ${baseRef}, so production would skip them:\n` +
      stale.map((e) => `  drizzle/${e.tag}.sql`).join("\n") +
      `\nRegenerate them on top of ${baseRef}: delete them (and their drizzle/meta/ snapshots and journal entries), ` +
      `merge or rebase onto ${baseRef}, then run pnpm db:generate (or pnpm db:new) again.`,
  );
}

if (errors.length > 0) {
  for (const error of errors) console.error(`::error::${error.replaceAll("\n", "%0A")}`);
  process.exit(1);
}
console.log(`${added.length} new migration(s), all after ${baseRef}'s. Existing migrations unchanged.`);
