import { sql } from "drizzle-orm";

import { getDb } from "./index";

/** Empties the in-memory test database, keeping the seeded distro catalog. */
export async function resetDb() {
  const db = await getDb();
  await db.execute(
    sql`truncate users, verification_codes, sessions, rate_limits cascade`,
  );
  return db;
}
