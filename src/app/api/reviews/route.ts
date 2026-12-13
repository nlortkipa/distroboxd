import { authenticateJson, resultResponse } from "@/lib/http";
import { saveReview } from "@/lib/reviews";

/**
 * POST /api/reviews: rate a distro, with an optional review. Replaces the
 * user's earlier rating of the same distro.
 * Body: `{ distro, rating: 1–10 (half stars), body? }`
 * 200: `{ id }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await saveReview(auth.db, auth.user.id, auth.body));
}
