// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { mockFetch, resetNavigation, router } from "@/test/navigation";
import { DeleteButton } from "./delete-button";
import { FollowButton } from "./follow-button";
import { LikeButton } from "./like-button";
import { ReviewEditor } from "./review-editor";
import { StarInput } from "./star-input";

vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(() => {
  cleanup();
  resetNavigation();
});

function body(fetch: ReturnType<typeof mockFetch>, call = 0) {
  const [url, init] = fetch.mock.calls[call];
  return {
    url,
    method: init?.method,
    json: JSON.parse(String(init?.body ?? "null")),
  };
}

it("picks half stars with the keyboard and clears the rating", async () => {
  const user = userEvent.setup();
  function Picker() {
    const [value, setValue] = useState(0);
    return <StarInput value={value} onChange={setValue} />;
  }
  render(<Picker />);
  await user.click(screen.getByRole("radio", { name: "3½ stars" }));
  expect(
    screen.getByText("3½ stars", { selector: "[aria-hidden]" }),
  ).toBeDefined();
  await user.keyboard("{ArrowRight}");
  expect(
    (screen.getByRole("radio", { name: "4 stars" }) as HTMLInputElement)
      .checked,
  ).toBe(true);
  await user.click(screen.getByRole("button", { name: "Clear rating" }));
  expect(screen.getByText("Not rated")).toBeDefined();
});

it("likes a review and keeps the server's count", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200, { liked: true, likes: 5 });
  render(<LikeButton reviewId="r1" liked={false} likes={3} canLike />);
  await user.click(
    screen.getByRole("button", { name: "Like review, 3 likes" }),
  );
  expect(body(fetch)).toEqual({
    url: "/api/reviews/r1/like",
    method: "POST",
    json: { liked: true },
  });
  const button = await screen.findByRole("button", {
    name: "Like review, 5 likes",
  });
  expect(button.getAttribute("aria-pressed")).toBe("true");
});

it("undoes a like that fails and says why", async () => {
  const user = userEvent.setup();
  mockFetch(401, { error: "Log in to do that." });
  render(<LikeButton reviewId="r1" liked={false} likes={3} canLike />);
  await user.click(screen.getByRole("button", { name: /Like review/ }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Log in to do that.",
  );
  expect(
    screen
      .getByRole("button", { name: "Like review, 3 likes" })
      .getAttribute("aria-pressed"),
  ).toBe("false");
});

it("only shows the like count when you can't like", () => {
  render(<LikeButton reviewId="r1" liked={false} likes={1} canLike={false} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("1 like")).toBeDefined();
});

it("follows and unfollows", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200, {});
  render(<FollowButton username="ada" following={false} />);
  await user.click(screen.getByRole("button", { name: "Follow ada" }));
  expect(body(fetch).json).toEqual({ username: "ada", following: true });
  const following = await screen.findByRole("button", {
    name: "Following ada",
  });
  expect(following.getAttribute("aria-pressed")).toBe("true");
  expect(router.refresh).toHaveBeenCalled();
});

it("asks before deleting, then sends DELETE", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(204);
  render(
    <DeleteButton
      url="/api/logs/1"
      label="Delete"
      accessibleLabel="Delete Fedora entry"
    />,
  );
  await user.click(screen.getByRole("button", { name: "Delete Fedora entry" }));
  expect(fetch).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Delete Fedora entry" }));
  await user.click(screen.getByRole("button", { name: "Yes, delete" }));
  expect(body(fetch)).toMatchObject({ url: "/api/logs/1", method: "DELETE" });
  expect(router.refresh).toHaveBeenCalled();
});

it("needs a rating before posting a review", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200, { id: "r1" });
  render(<ReviewEditor distro="fedora" distroName="Fedora" />);
  await user.click(screen.getByRole("button", { name: "Post" }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Choose a star rating first.",
  );
  expect(fetch).not.toHaveBeenCalled();

  await user.click(screen.getByRole("radio", { name: "4½ stars" }));
  await user.type(screen.getByLabelText("Review (optional)"), "Great");
  await user.click(screen.getByRole("button", { name: "Post" }));
  expect(body(fetch)).toEqual({
    url: "/api/reviews",
    method: "POST",
    json: { distro: "fedora", rating: 9, body: "Great" },
  });
  expect(await screen.findByText("Saved.")).toBeDefined();
});

it("shows an existing review with edit and delete", async () => {
  const user = userEvent.setup();
  render(
    <ReviewEditor
      distro="fedora"
      distroName="Fedora"
      review={{ id: "r1", rating: 6, body: "Fine" }}
    />,
  );
  expect(screen.getByRole("img", { name: "3 stars" })).toBeDefined();
  expect(screen.getByText("Fine")).toBeDefined();
  await user.click(screen.getByRole("button", { name: "Edit your review" }));
  expect(
    (screen.getByRole("radio", { name: "3 stars" }) as HTMLInputElement)
      .checked,
  ).toBe(true);
  expect(
    (screen.getByLabelText("Review (optional)") as HTMLTextAreaElement).value,
  ).toBe("Fine");
});
