// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import NotFound from "./not-found";

afterEach(cleanup);

it("explains the missing page and offers a way home", () => {
  render(<NotFound />);

  const main = within(screen.getByRole("main"));
  expect(
    main.getByRole("heading", { level: 1, name: "404 Not found" }),
  ).toBeDefined();
  expect(
    main.getByText("The page you’re looking for doesn’t exist."),
  ).toBeDefined();
  expect(main.getByRole("link", { name: "Go home" }).getAttribute("href")).toBe(
    "/",
  );
});
