// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import Home from "./page";

afterEach(cleanup);

it("renders the heading and lists the API endpoints", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", { level: 1, name: "distroboxd" }),
  ).toBeDefined();
  expect(screen.getByText("/api/health")).toBeDefined();
  expect(screen.getByText("/api/greet")).toBeDefined();
});
