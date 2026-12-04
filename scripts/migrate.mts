// Applies pending migrations from drizzle/ to the database.
//
//   pnpm db:migrate            local database (DATABASE_URL or compose.yaml)
//   Vercel production build    production database, before `next build`
//
// Runs under Node's built-in TypeScript support, so only relative imports
// and packages (no "@/..." aliases).

import nextEnv from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { LOCAL_DATABASE_URL } from "../src/db/url.ts";

nextEnv.loadEnvConfig(process.cwd());

// Arbitrary constant. Two deployments building at once would otherwise race to
// apply the same migration; the second waits here and then finds nothing to do.
const MIGRATION_LOCK_ID = 7_302_215;

const vercelEnv = process.env.VERCEL_ENV;
// Migrations need a direct connection; Neon's pooled URL can't hold the lock.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url && vercelEnv === "production") {
  console.error("DATABASE_URL is not set for this production build. Is the Neon integration connected?");
  process.exit(1);
}
if (!url && vercelEnv) {
  console.log(`No database is connected to the ${vercelEnv} environment; skipping migrations.`);
  process.exit(0);
}

const client = new pg.Client({ connectionString: url ?? LOCAL_DATABASE_URL });

try {
  await client.connect();
} catch (error) {
  console.error(`Could not connect to the database: ${(error as Error).message}`);
  if (!url) console.error("Start the local database first: pnpm db:up");
  process.exit(1);
}

try {
  await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
  const target = url ? new URL(url).host : "local database";
  console.log(`Applying migrations to ${target}…`);
  await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  console.log("Migrations are up to date.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await client.query("select pg_advisory_unlock($1)", [MIGRATION_LOCK_ID]).catch(() => {});
  await client.end();
}
