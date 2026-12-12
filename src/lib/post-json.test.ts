import { afterEach, expect, it, vi } from "vitest";

import { postJson } from "./post-json";

afterEach(() => {
  vi.unstubAllGlobals();
});

const reply = (response: Response) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => response),
  );

it("returns the JSON of a successful reply", async () => {
  reply(Response.json({ email: "tux@example.org" }, { status: 201 }));
  expect(await postJson("/api", {})).toEqual({
    ok: true,
    data: { email: "tux@example.org" },
  });
});

it("accepts an empty 204", async () => {
  reply(new Response(null, { status: 204 }));
  expect(await postJson("/api", {})).toEqual({ ok: true, data: {} });
});

it("doesn't report success when a successful reply can't be read", async () => {
  reply(new Response("{", { status: 201 }));
  expect(await postJson("/api", {})).toMatchObject({ ok: false });
});

it("passes on the server's error and details", async () => {
  reply(Response.json({ error: "Nope.", field: "code" }, { status: 400 }));
  expect(await postJson("/api", {})).toEqual({
    ok: false,
    error: "Nope.",
    field: "code",
  });
});

it("explains a network failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("offline");
    }),
  );
  expect(await postJson("/api", {})).toMatchObject({
    ok: false,
    error: expect.stringContaining("Couldn’t reach distroboxd"),
  });
});
