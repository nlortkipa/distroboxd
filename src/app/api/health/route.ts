/** GET /api/health: liveness check for uptime monitors and smoke tests. */
export async function GET() {
  return Response.json({ status: "ok" });
}
