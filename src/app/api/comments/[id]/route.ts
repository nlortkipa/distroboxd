import { authenticate, resultResponse } from "@/lib/http";
import { isUuid, notFound } from "@/lib/problem";
import { deleteComment } from "@/lib/reviews";

/** DELETE /api/comments/:id: by the comment's author or the review's author. 204. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/comments/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("comment"));
  return resultResponse(await deleteComment(auth.db, auth.user.id, id), 204);
}
