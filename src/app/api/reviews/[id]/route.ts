import { authenticate, resultResponse } from "@/lib/http";
import { isUuid, notFound } from "@/lib/problem";
import { deleteReview } from "@/lib/reviews";

/** DELETE /api/reviews/:id: delete your rating and review. 204. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/reviews/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("review"));
  return resultResponse(await deleteReview(auth.db, auth.user.id, id), 204);
}
