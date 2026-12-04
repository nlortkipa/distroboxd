import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { LOCAL_DATABASE_URL } from "./src/db/url";

// Same .env files as `next dev`, so drizzle-kit talks to the same database.
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? LOCAL_DATABASE_URL,
  },
  strict: true,
  verbose: true,
});
