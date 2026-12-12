import path from "node:path";

import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import * as schema from "./schema";

export { schema };
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

const migrationsFolder = path.join(process.cwd(), "drizzle");

// Production (Vercel) uses Neon through DATABASE_URL. Without it, development
// and tests use PGlite, a full Postgres compiled to WebAssembly that runs inside
// the Node.js process: `pnpm dev` needs no database server or setup. Its data
// lives in .pglite/ (git-ignored); delete the folder to start over.
async function connect(): Promise<Database> {
  // Tests truncate tables, so they never touch DATABASE_URL, even if it's set.
  const test = process.env.NODE_ENV === "test";
  const url = test ? undefined : process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle({ client: neon(url), schema }) as unknown as Database;
  }
  if (process.env.VERCEL && !test) {
    throw new Error("DATABASE_URL is not set.");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // Tests get a fresh in-memory database per test file.
  const dataDir = test
    ? undefined
    : (process.env.PGLITE_DATA_DIR ?? path.join(process.cwd(), ".pglite"));
  const db = drizzle({ client: new PGlite(dataDir), schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as Database;
}

// Keep one connection per process, including across dev-server hot reloads:
// two PGlite instances must never open the same data directory.
const globalForDb = globalThis as typeof globalThis & {
  distroboxdDb?: Promise<Database>;
};

export function getDb(): Promise<Database> {
  globalForDb.distroboxdDb ??= connect().catch((error: unknown) => {
    globalForDb.distroboxdDb = undefined;
    throw error;
  });
  return globalForDb.distroboxdDb;
}

/** Postgres unique_violation, raised when a username or email is taken. */
export function uniqueViolation(error: unknown): string | undefined {
  // Drizzle wraps driver errors; the Postgres error is the cause.
  for (let e = error; e && typeof e === "object"; e = (e as Error).cause) {
    if ("code" in e && e.code === "23505") {
      return "constraint" in e ? String(e.constraint) : "";
    }
  }
}
