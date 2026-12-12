// @vitest-environment jsdom
import { Activity } from "react";
import { renderToString } from "react-dom/server";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { resetNavigation, router } from "@/test/navigation";
import { AuthForm } from "./auth-form";

vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(() => {
  cleanup();
  resetNavigation();
});

it("prevents native form submission before the page is interactive", () => {
  const root = document.createElement("div");
  root.innerHTML = renderToString(<AuthForm mode="signup" />);
  expect(root.querySelector("fieldset")?.disabled).toBe(true);
});

it("resets a revealed password and validation when Next hides a cached route", async () => {
  const user = userEvent.setup();
  const view = (visible: boolean) => (
    <Activity mode={visible ? "visible" : "hidden"}>
      <AuthForm mode="login" />
    </Activity>
  );
  const { rerender } = render(view(true));
  const password = screen.getByLabelText<HTMLInputElement>("Password");
  await user.type(password, "sample-pass");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(screen.getByRole("alert")).toBeDefined();
  rerender(view(false));
  expect(password.value).toBe("");
  rerender(view(true));
  expect(screen.getByLabelText<HTMLInputElement>("Password").type).toBe(
    "password",
  );
  expect(screen.queryByRole("alert")).toBeNull();
});

it("also clears credentials when the browser hides the document", async () => {
  const user = userEvent.setup();
  render(<AuthForm mode="signup" />);
  const password = screen.getByLabelText<HTMLInputElement>("Password");
  await user.type(password, "sample-pass");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  fireEvent(window, new Event("pagehide"));
  expect(password.value).toBe("");
  expect(password.type).toBe("password");
});

it("keeps labels linked to their own inputs across cached forms", () => {
  render(
    <>
      <AuthForm mode="signup" />
      <AuthForm mode="login" />
    </>,
  );
  const passwords = screen.getAllByLabelText("Password");
  expect(passwords).toHaveLength(2);
  expect(passwords[0].id).not.toBe(passwords[1].id);
});

it("ignores a reply that arrives after the user left the form", async () => {
  const user = userEvent.setup();
  let answer: (response: Response) => void = () => {};
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))),
  );
  const view = (visible: boolean) => (
    <Activity mode={visible ? "visible" : "hidden"}>
      <AuthForm mode="signup" />
    </Activity>
  );
  const { rerender } = render(view(true));
  await user.type(screen.getByLabelText("Username"), "tux");
  await user.type(screen.getByLabelText("Email"), "tux@example.org");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  rerender(view(false));
  await act(async () => {
    answer(Response.json({ email: "tux@example.org" }, { status: 201 }));
  });
  expect(router.push).not.toHaveBeenCalled();
});
