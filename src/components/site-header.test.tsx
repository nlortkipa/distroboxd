// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { SiteHeader } from "./site-header";

afterEach(() => {
  cleanup();
  Object.defineProperty(window, "scrollY", { value: 0, writable: true });
});

it("marks the header as scrolled only after scrolling past the threshold", () => {
  Object.defineProperty(window, "scrollY", { value: 0, writable: true });
  render(<SiteHeader>Nav</SiteHeader>);

  const header = screen.getByRole("banner");
  expect(header.getAttribute("data-scrolled")).toBeNull();

  act(() => {
    Object.defineProperty(window, "scrollY", { value: 40, writable: true });
    window.dispatchEvent(new Event("scroll"));
  });
  expect(header.getAttribute("data-scrolled")).toBe("true");

  act(() => {
    Object.defineProperty(window, "scrollY", { value: 0, writable: true });
    window.dispatchEvent(new Event("scroll"));
  });
  expect(header.getAttribute("data-scrolled")).toBeNull();
});
