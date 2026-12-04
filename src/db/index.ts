import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { databaseUrl } from "./url";

export type Db = NodePgDatabase<typeof schema>;

// Created on first use rather than on import, so `next build` (which imports
// every page) works without database credentials. In development the module is
// re-evaluated on every edit, so the instance lives on globalThis to avoid
// leaking connections.
const globalForDb = globalThis as unknown as { db?: Db };

/** The app's database client: one connection pool per server instance. */
export function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;
  const pool = new Pool({ connectionString: databaseUrl(), max: 10, idleTimeoutMillis: 5_000 });
  // Lets Vercel close idle connections before a function instance is suspended.
  attachDatabasePool(pool);
  return (globalForDb.db = drizzle({ client: pool, schema }));
}

export { schema };
