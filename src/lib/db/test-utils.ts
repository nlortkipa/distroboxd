import { sql } from "drizzle-orm";

import { getDb } from "./index";

/** Empties every table of the in-memory test database. */
export async function resetDb() {
  const db = await getDb();
  await db.execute(
    sql`truncate users, verification_codes, sessions, rate_limits cascade`,
  );
  return db;
}
