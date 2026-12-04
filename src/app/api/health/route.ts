import { connection } from "next/server";

// Backend placeholder: a Vercel Function evaluated on every request.
export async function GET() {
  await connection();

  return Response.json({
    status: "ok",
    env: process.env.VERCEL_ENV ?? "development",
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    time: new Date().toISOString(),
  });
}
