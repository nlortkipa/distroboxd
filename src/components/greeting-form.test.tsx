// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GreetingForm } from "./greeting-form";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("GreetingForm", () => {
  it("shows the greeting returned by the API", async () => {
    const fetchMock = mockFetch(200, { message: "Hello, Ada!" });
    render(<GreetingForm />);

    await userEvent.type(screen.getByLabelText("Your name"), "Ada");
    await userEvent.click(screen.getByRole("button", { name: "Say hello" }));

    expect(await screen.findByText("Hello, Ada!")).toBeDefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/greet",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "Ada" }),
      }),
    );
  });

  it("shows the API error message", async () => {
    mockFetch(400, { error: "`name` must not be empty." });
    render(<GreetingForm />);

    await userEvent.click(screen.getByRole("button", { name: "Say hello" }));

    expect(await screen.findByText("`name` must not be empty.")).toBeDefined();
  });

  it("clears the error once the user edits the name", async () => {
    mockFetch(400, { error: "`name` must not be empty." });
    render(<GreetingForm />);

    await userEvent.click(screen.getByRole("button", { name: "Say hello" }));
    await screen.findByText("`name` must not be empty.");
    await userEvent.type(screen.getByLabelText("Your name"), "A");

    expect(screen.queryByText("`name` must not be empty.")).toBeNull();
  });
});
