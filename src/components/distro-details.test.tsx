// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import type { Distro } from "@/lib/distros";
import { DistroDetails } from "./distro-details";

afterEach(cleanup);

const manjaro: Distro = {
  id: "1",
  slug: "manjaro",
  name: "Manjaro",
  logo: "manjaro",
  description: "Manjaro builds on Arch Linux.",
  base: "Arch Linux",
  desktopEnvironments: ["KDE Plasma", "GNOME", "Xfce"],
  releaseModel: "rolling",
  website: "https://manjaro.org/",
  createdAt: new Date(),
};

function fact(term: string) {
  const dt = screen.getByText(term, { selector: "dt" });
  return dt.nextElementSibling as HTMLElement;
}

it("shows the distro's name, description and facts", () => {
  render(<DistroDetails distro={manjaro} />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Manjaro" }),
  ).toBeDefined();
  expect(screen.getByText("Manjaro builds on Arch Linux.")).toBeDefined();
  expect(fact("Based on").textContent).toBe("Arch Linux");
  expect(fact("Release model").textContent).toBe("Rolling release");
  expect(
    within(fact("Desktop environments"))
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(["KDE Plasma", "GNOME", "Xfce"]);
  expect(
    screen
      .getByRole("link", { name: "Official website: manjaro.org" })
      .getAttribute("href"),
  ).toBe("https://manjaro.org/");
});

it("labels fixed releases", () => {
  render(<DistroDetails distro={{ ...manjaro, releaseModel: "fixed" }} />);
  expect(fact("Release model").textContent).toBe("Fixed release");
});

it("shows empty rating and review sections until reviews exist", () => {
  render(<DistroDetails distro={manjaro} />);
  const ratings = within(screen.getByRole("region", { name: "Ratings" }));
  expect(ratings.getByText("No ratings yet")).toBeDefined();
  const reviews = within(screen.getByRole("region", { name: "Reviews" }));
  expect(reviews.getByText("No reviews yet")).toBeDefined();
  expect(screen.queryByRole("button")).toBeNull();
});
