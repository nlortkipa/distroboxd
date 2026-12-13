import { authenticateJson, resultResponse } from "@/lib/http";
import { isUuid, notFound } from "@/lib/problem";
import { setLike } from "@/lib/reviews";

/**
 * POST /api/reviews/:id/like: like or unlike a review.
 * Body: `{ liked: boolean }`. 200: `{ liked, likes }`
 */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/reviews/[id]/like">,
) {
  const { id } = await ctx.params;
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("review"));
  return resultResponse(
    await setLike(auth.db, auth.user.id, id, auth.body.liked),
  );
}
