import { authenticateJson, resultResponse } from "@/lib/http";
import { createList } from "@/lib/lists";

/**
 * POST /api/lists: create a list.
 * Body: `{ name, description?, distro? }` (a first distro). 201: `{ id }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(
    await createList(auth.db, auth.user.id, auth.body),
    201,
  );
}
