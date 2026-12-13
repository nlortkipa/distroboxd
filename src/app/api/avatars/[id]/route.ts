import { getDb } from "@/lib/db";
import { isUuid } from "@/lib/problem";
import { findAvatar } from "@/lib/settings";

/**
 * GET /api/avatars/:userId?v=<version>: the avatar image. URLs carry the
 * upload time as `v`, so a new avatar gets a new URL and this one can be
 * cached for good.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/avatars/[id]">,
) {
  const { id } = await ctx.params;
  const avatar = isUuid(id) ? await findAvatar(await getDb(), id) : undefined;
  if (!avatar) return new Response(null, { status: 404 });
  const versioned = new URL(request.url).searchParams.has("v");
  return new Response(new Uint8Array(avatar.bytes), {
    headers: {
      "content-type": avatar.type,
      "cache-control": versioned
        ? "public, max-age=31536000, immutable"
        : "public, max-age=60",
      "x-content-type-options": "nosniff",
    },
  });
}
