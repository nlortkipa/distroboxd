import { authenticateJson, resultResponse } from "@/lib/http";
import { isUuid, notFound } from "@/lib/problem";
import { addComment } from "@/lib/reviews";

/** POST /api/reviews/:id/comments: comment on a review. Body: `{ body }`. 201: `{ id }` */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/reviews/[id]/comments">,
) {
  const { id } = await ctx.params;
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("review"));
  return resultResponse(
    await addComment(auth.db, auth.user.id, id, auth.body),
    201,
  );
}
