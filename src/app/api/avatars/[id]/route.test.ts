import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, routeContext } from "@/test/members";
import { GET } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("answers 404 without an avatar or for a malformed id", async () => {
  const request = new Request("http://localhost/api/avatars/x");
  expect((await GET(request, routeContext({ id: tux.id }))).status).toBe(404);
  expect((await GET(request, routeContext({ id: "x" }))).status).toBe(404);
});
