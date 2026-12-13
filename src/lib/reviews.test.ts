import { beforeEach, describe, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { findDistro } from "./distros";
import { setFollow } from "./follows";
import { listNotifications } from "./notifications";
import {
  addComment,
  deleteComment,
  deleteReview,
  findReview,
  listComments,
  listReviews,
  ratingStats,
  saveReview,
  setLike,
} from "./reviews";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
let ada: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
  ada = await createMember(db, "ada");
});

async function review(member: Member, input: Record<string, unknown>) {
  const result = await saveReview(db, member.id, input);
  if (!result.ok) throw new Error(result.error);
  return result.id;
}

describe("saveReview", () => {
  it("keeps one review per member per distro", async () => {
    const first = await review(tux, {
      distro: "fedora",
      rating: 7,
      body: " Good ",
    });
    const second = await review(tux, { distro: "fedora", rating: 8 });
    expect(second).toBe(first);
    expect(await findReview(db, first)).toMatchObject({
      rating: 8,
      body: "",
      author: { username: "tux", avatar: null },
      distro: { slug: "fedora" },
    });
  });

  it.each([
    [{ distro: "fedora", rating: 0 }, "rating"],
    [{ distro: "fedora", rating: 4.5 }, "rating"],
    [{ distro: "fedora", rating: 11 }, "rating"],
    [{ distro: "nope", rating: 5 }, "distro"],
    [{ distro: "fedora", rating: 5, body: "x".repeat(5001) }, "body"],
  ])("rejects %o", async (input, field) => {
    expect(await saveReview(db, tux.id, input)).toMatchObject({
      ok: false,
      status: 400,
      field,
    });
  });

  it("lets only the author delete it", async () => {
    const id = await review(tux, { distro: "fedora", rating: 7 });
    expect(await deleteReview(db, ada.id, id)).toMatchObject({ status: 404 });
    expect(await deleteReview(db, tux.id, id)).toEqual({ ok: true });
    expect(await findReview(db, id)).toBeUndefined();
  });
});

describe("likes", () => {
  it("counts likes, tells the author once, and withdraws it on unlike", async () => {
    const id = await review(tux, { distro: "fedora", rating: 7 });
    expect(await setLike(db, ada.id, id, true)).toEqual({
      ok: true,
      liked: true,
      likes: 1,
    });
    expect(await setLike(db, ada.id, id, true)).toMatchObject({ likes: 1 });
    expect(await findReview(db, id, ada.id)).toMatchObject({
      liked: true,
      likes: 1,
    });
    expect(await findReview(db, id, tux.id)).toMatchObject({ liked: false });
    expect(await listNotifications(db, tux.id)).toMatchObject([
      { type: "like", actor: { username: "ada" }, distroName: "Fedora" },
    ]);

    expect(await setLike(db, ada.id, id, false)).toMatchObject({ likes: 0 });
    expect(await listNotifications(db, tux.id)).toEqual([]);
  });

  it("doesn't notify you about your own like", async () => {
    const id = await review(tux, { distro: "fedora", rating: 7 });
    await setLike(db, tux.id, id, true);
    expect(await listNotifications(db, tux.id)).toEqual([]);
  });

  it("rejects bad input and unknown reviews", async () => {
    const id = await review(tux, { distro: "fedora", rating: 7 });
    expect(await setLike(db, ada.id, id, "yes")).toMatchObject({ status: 400 });
    expect(
      await setLike(db, ada.id, "00000000-0000-4000-8000-000000000000", true),
    ).toMatchObject({ status: 404 });
  });
});

describe("comments", () => {
  it("adds comments in order and notifies the review's author", async () => {
    const id = await review(tux, { distro: "fedora", rating: 7 });
    await addComment(db, ada.id, id, { body: "First" });
    await addComment(db, tux.id, id, { body: "Thanks" });
    expect(
      (await listComments(db, id)).map((c) => [c.author.username, c.body]),
    ).toEqual([
      ["ada", "First"],
      ["tux", "Thanks"],
    ]);
    expect(await findReview(db, id)).toMatchObject({ comments: 2 });
    expect(await listNotifications(db, tux.id)).toMatchObject([
      { type: "comment", comment: "First", reviewId: id },
    ]);
    expect(await addComment(db, ada.id, id, { body: "  " })).toMatchObject({
      field: "body",
    });
  });

  it("lets the commenter or the review's author delete a comment", async () => {
    const grace = await createMember(db, "grace");
    const id = await review(tux, { distro: "fedora", rating: 7 });
    const first = await addComment(db, ada.id, id, { body: "One" });
    const second = await addComment(db, ada.id, id, { body: "Two" });
    if (!first.ok || !second.ok) throw new Error("comment failed");
    expect(await deleteComment(db, grace.id, first.id)).toMatchObject({
      status: 404,
    });
    expect(await deleteComment(db, ada.id, first.id)).toEqual({ ok: true });
    expect(await deleteComment(db, tux.id, second.id)).toEqual({ ok: true });
    expect(await listComments(db, id)).toEqual([]);
  });
});

describe("listReviews and ratingStats", () => {
  it("filters by distro, author, text and people you follow", async () => {
    const grace = await createMember(db, "grace");
    await review(tux, { distro: "fedora", rating: 7, body: "Nice" });
    await review(ada, { distro: "fedora", rating: 4 });
    await review(grace, { distro: "debian", rating: 10, body: "Stable" });
    const fedora = await findDistro(db, "fedora");

    const names = (rows: { author: { username: string } }[]) =>
      rows.map((row) => row.author.username).sort();
    expect(names(await listReviews(db, { distroId: fedora!.id }))).toEqual([
      "ada",
      "tux",
    ]);
    expect(names(await listReviews(db, { authorId: ada.id }))).toEqual(["ada"]);
    expect(names(await listReviews(db, { withBody: true }))).toEqual([
      "grace",
      "tux",
    ]);
    expect(await listReviews(db, { following: tux.id })).toEqual([]);
    await setFollow(db, tux.id, { username: "grace", following: true });
    expect(names(await listReviews(db, { following: tux.id }))).toEqual([
      "grace",
    ]);

    expect(await ratingStats(db, fedora!.id)).toEqual({
      count: 2,
      average: 5.5,
      histogram: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    });
  });

  it("has no average without ratings", async () => {
    const fedora = await findDistro(db, "fedora");
    expect(await ratingStats(db, fedora!.id)).toMatchObject({
      count: 0,
      average: null,
    });
  });
});
