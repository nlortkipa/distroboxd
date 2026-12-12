// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { resetNavigation, router, setSearchParams } from "@/test/navigation";
import { VerifyEmailForm } from "./verify-email-form";

vi.mock("next/navigation", () => import("@/test/navigation"));

/**
 * Fakes the API. GET (code status) answers with the next of `waits`,
 * repeating the last, and `locked`; POST answers with `post`.
 */
function api({
  waits = [0],
  locked = false,
  post = [200, {}],
}: { waits?: number[]; locked?: boolean; post?: [number, unknown] } = {}) {
  const queue = [...waits];
  const fetch = vi.fn<typeof globalThis.fetch>(async (_url, init) => {
    const retryAfter = queue.length > 1 ? queue.shift() : queue[0];
    const [status, body] =
      init?.method === "POST" ? post : [200, { retryAfter, locked }];
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    } as Response;
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const posts = (fetch: ReturnType<typeof api>) =>
  fetch.mock.calls.filter(([, init]) => init?.method === "POST");

beforeEach(() => {
  setSearchParams({ email: "tux@example.org" });
  api();
});
afterEach(() => {
  cleanup();
  resetNavigation();
  vi.useRealTimers();
});

// One act per second, so each tick re-renders and schedules the next.
function tick(seconds: number) {
  for (let i = 0; i < seconds; i++) act(() => vi.advanceTimersByTime(1000));
}

it("names the address, and asks for a one-time code", () => {
  render(<VerifyEmailForm />);
  expect(screen.getByText("tux@example.org")).toBeDefined();
  const input = screen.getByLabelText("Verification code");
  expect(input.getAttribute("autocomplete")).toBe("one-time-code");
  expect(input.getAttribute("inputmode")).toBe("numeric");
});

it("checks the code locally before sending it", async () => {
  const user = userEvent.setup();
  const fetch = api();
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "12a{Enter}");
  expect(screen.getByRole("alert").textContent).toBe(
    "Enter the 6-digit code from the email.",
  );
  expect(posts(fetch)).toEqual([]);
});

it("verifies the code and goes home", async () => {
  const user = userEvent.setup();
  const fetch = api({ post: [200, { username: "tux" }] });
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "042 917{Enter}");
  expect(fetch).toHaveBeenCalledWith(
    "/api/auth/verify-email",
    expect.objectContaining({
      body: JSON.stringify({ email: "tux@example.org", code: "042917" }),
    }),
  );
  expect(router.push).toHaveBeenCalledWith("/");
});

it.each([
  ["That code is incorrect. 4 attempts left.", "code"],
  ["This code has expired. Request a new one.", "code"],
])("shows “%s” on the code field", async (error, field) => {
  const user = userEvent.setup();
  api({ post: [400, { error, field }] });
  render(<VerifyEmailForm />);
  const input = screen.getByLabelText("Verification code");
  await user.type(input, "123456{Enter}");
  expect(screen.getByRole("alert").textContent).toBe(error);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(router.push).not.toHaveBeenCalled();
});

it("doesn't show developer notes", () => {
  render(<VerifyEmailForm />);
  expect(screen.queryByText(/RESEND_API_KEY/)).toBeNull();
});

it("asks the server how long until a resend when it loads", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  setSearchParams({ email: "tux+a@example.org" });
  const fetch = api({ waits: [42] });
  render(<VerifyEmailForm />);
  // Not clickable until the server has answered.
  expect(screen.getByRole("button", { name: "Resend code" }).ariaDisabled).toBe(
    "true",
  );
  expect(await screen.findByText("Resend code in 42s")).toBeDefined();
  expect(fetch).toHaveBeenCalledWith(
    "/api/auth/resend-code?email=tux%2Ba%40example.org",
    { cache: "no-store" },
  );
  await act(async () => {}); // let the countdown effect schedule its timer
  tick(42);
  expect(screen.getByRole("button", { name: "Resend code" }).ariaDisabled).toBe(
    "false",
  );
});

it("offers a resend straight away when the server allows one", async () => {
  render(<VerifyEmailForm />);
  const button = screen.getByRole("button", { name: "Resend code" });
  await vi.waitFor(() => expect(button.ariaDisabled).toBe("false"));
});

it("resends the code, then counts down from the server's new wait", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ delay: null });
  const fetch = api({ waits: [0, 60] });
  render(<VerifyEmailForm />);
  const button = screen.getByRole("button", { name: "Resend code" });
  await vi.waitFor(() => expect(button.ariaDisabled).toBe("false"));
  await user.click(button);
  expect(posts(fetch)).toEqual([
    [
      "/api/auth/resend-code",
      expect.objectContaining({
        body: JSON.stringify({ email: "tux@example.org" }),
      }),
    ],
  ]);
  expect(await screen.findByText("Resend code in 1:00")).toBeDefined();
  // Only announced to screen readers; the email is already on the page.
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("New code sent.");
  expect(status.className).toBe("sr-only");
  expect(screen.queryByText(/We sent a new code/)).toBeNull();
  await act(async () => {});
  tick(18);
  expect(screen.getByText("Resend code in 42s")).toBeDefined();
  tick(42);
  expect(screen.getByRole("button", { name: "Resend code" })).toBeDefined();
});

it("shows the hourly wait after the last code of the hour", async () => {
  const user = userEvent.setup();
  api({ waits: [0, 3540] });
  render(<VerifyEmailForm />);
  const button = screen.getByRole("button", { name: "Resend code" });
  await vi.waitFor(() => expect(button.ariaDisabled).toBe("false"));
  await user.click(button);
  expect(await screen.findByText("Resend code in 59:00")).toBeDefined();
});

it("turns a cooldown reply into a countdown instead of an error", async () => {
  const user = userEvent.setup();
  api({
    post: [
      429,
      {
        error: "Wait 39 seconds before requesting another code.",
        reason: "cooldown",
        retryAfter: 39,
      },
    ],
  });
  render(<VerifyEmailForm />);
  const button = screen.getByRole("button", { name: "Resend code" });
  await vi.waitFor(() => expect(button.ariaDisabled).toBe("false"));
  await user.click(button);
  expect(await screen.findByText("Resend code in 39s")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("disables Verify after too many wrong codes, until a new one is sent", async () => {
  const user = userEvent.setup();
  api({
    post: [
      429,
      {
        error: "Too many wrong attempts. Request a new code.",
        field: "code",
        reason: "code-locked",
      },
    ],
  });
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "123456{Enter}");
  const verify = screen.getByRole<HTMLButtonElement>("button", {
    name: /Verify/,
  });
  expect(verify.disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe(
    "Too many wrong attempts. Request a new code.",
  );
  // Typing doesn't hide why Verify is disabled.
  const input = screen.getByLabelText<HTMLInputElement>("Verification code");
  await user.type(input, "7");
  expect(screen.getByRole("alert").textContent).toBe(
    "Too many wrong attempts. Request a new code.",
  );

  api({ waits: [0, 60] });
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  await vi.waitFor(() => expect(verify.disabled).toBe(false));
  expect(screen.queryByRole("alert")).toBeNull();
  // The old code is cleared, ready for the new one.
  expect(input.value).toBe("");
});

it("stays locked after a refresh, with a countdown to the next code", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ delay: null });
  api({ waits: [35, 60], locked: true });
  render(<VerifyEmailForm />);
  expect(await screen.findByText("Resend code in 35s")).toBeDefined();
  const verify = screen.getByRole<HTMLButtonElement>("button", {
    name: /Verify/,
  });
  expect(verify.disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe(
    "Too many wrong attempts. Request a new code.",
  );

  await act(async () => {});
  tick(35);
  api({ waits: [60] });
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  await vi.waitFor(() => expect(verify.disabled).toBe(false));
});

/** A reply that arrives when the test says so. */
function later(status: number, body: unknown) {
  let send!: () => void;
  const reply = new Promise<Response>((resolve) => {
    send = () =>
      resolve({
        ok: status < 300,
        status,
        json: async () => body,
      } as Response);
  });
  return { reply, send };
}

it("ignores a late reply about a code that a resend replaced", async () => {
  const user = userEvent.setup();
  const verify = later(400, {
    error: "That code is incorrect. Request a new code.",
    field: "code",
    reason: "code-locked",
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof globalThis.fetch>(async (url, init) => {
      if (url === "/api/auth/verify-email") return verify.reply;
      const body = init?.method === "POST" ? {} : { retryAfter: 0 };
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
  render(<VerifyEmailForm />);
  const resend = screen.getByRole("button", { name: "Resend code" });
  await vi.waitFor(() => expect(resend.ariaDisabled).toBe("false"));
  await user.type(screen.getByLabelText("Verification code"), "123456{Enter}");
  await user.click(resend);
  await screen.findByText("New code sent.");

  await act(async () => verify.send());
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: /Verify/,
  });
  expect(button.disabled).toBe(false);
  expect(screen.queryByRole("alert")).toBeNull();
});

it("can verify again after a reply arrived while the page was hidden", async () => {
  const user = userEvent.setup();
  const verify = later(400, { error: "Wrong", field: "code" });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof globalThis.fetch>(async (url) =>
      url === "/api/auth/verify-email"
        ? verify.reply
        : ({
            ok: true,
            status: 200,
            json: async () => ({ retryAfter: 0 }),
          } as Response),
    ),
  );
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <VerifyEmailForm />
    </Activity>
  );
  const { rerender } = render(page("visible"));
  await user.type(screen.getByLabelText("Verification code"), "123456{Enter}");
  expect(screen.getByRole("button", { name: /Verifying/ })).toBeDefined();

  rerender(page("hidden"));
  await act(async () => verify.send());
  rerender(page("visible"));
  expect(screen.getByRole("button", { name: /Verify email/ })).toBeDefined();
});

it("explains a link without an email", () => {
  setSearchParams({});
  render(<VerifyEmailForm />);
  expect(screen.queryByLabelText("Verification code")).toBeNull();
  expect(screen.getByRole("link", { name: "Create an account" })).toBeDefined();
});
