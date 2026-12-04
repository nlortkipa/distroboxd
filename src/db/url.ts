/** Matches compose.yaml. Used when DATABASE_URL isn't set outside production. */
export const LOCAL_DATABASE_URL = "postgres://distroboxd:distroboxd@localhost:5432/distroboxd";

/**
 * Connection string for the app. On Vercel this is Neon's pooled URL, set by
 * the Neon integration; locally it falls back to the Docker database.
 */
export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (url) return url;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set.");
  }
  return LOCAL_DATABASE_URL;
}
