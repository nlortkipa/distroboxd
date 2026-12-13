import { authenticateJson, resultResponse } from "@/lib/http";
import { createLog } from "@/lib/logs";

/**
 * POST /api/logs: log a distro.
 * Body: `{ distro, startedOn, endedOn?, version?, desktopEnvironment?,
 * hardware?, notes?, dailyDriver?, rating?, review? }`
 * 201: `{ id }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await createLog(auth.db, auth.user.id, auth.body), 201);
}
