import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { setFollow } from "@/lib/follows";
import { unreadCount } from "@/lib/notifications";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("marks every notification read", async () => {
  const ada = await createMember(db, "ada");
  await setFollow(db, ada.id, { username: "tux", following: true });
  const response = await POST(memberRequest("POST", tux, {}));
  expect(await response.json()).toEqual({ marked: 1 });
  expect(await unreadCount(db, tux.id)).toBe(0);
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
