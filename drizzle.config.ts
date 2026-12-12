import { defineConfig } from "drizzle-kit";

// `pnpm db:generate` writes SQL migrations to drizzle/ from the schema.
// `pnpm db:migrate` applies them to DATABASE_URL (Vercel runs it before each
// production build). Without DATABASE_URL the app uses an embedded database and
// applies the migrations itself, so local development needs neither command.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
