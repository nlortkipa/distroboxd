// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { DistroShelf } from "./distro-shelf";

const originalShowModal = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;

afterEach(() => {
  cleanup();
  HTMLDialogElement.prototype.showModal = originalShowModal;
  HTMLDialogElement.prototype.close = originalClose;
});

it("opens a selected distro with the corresponding project link", async () => {
  // jsdom has no native top layer.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const user = userEvent.setup();
  render(<DistroShelf />);
  for (const [name, url] of [
    ["Arch Linux", "https://archlinux.org/"],
    ["Linux Mint", "https://linuxmint.com/"],
  ]) {
    const button = screen.getByRole("button", { name });
    button.focus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name });
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(
      within(dialog)
        .getByRole("link", { name: "Official website" })
        .getAttribute("href"),
    ).toBe(url);
    expect(within(dialog).getByRole("button", { name: "Close" })).toBeDefined();
    dialog.removeAttribute("open");
    fireEvent(dialog, new Event("close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  }
});

it("advances to a partial last card before wrapping at either end", async () => {
  const user = userEvent.setup();
  render(<DistroShelf />);
  const list = screen.getByRole("list");
  const next = screen.getByRole("button", { name: "Next distros" });
  const previous = screen.getByRole("button", { name: "Previous distros" });
  Object.defineProperties(list, {
    clientWidth: { value: 350 },
    scrollWidth: { value: 1500 },
  });
  list.scrollTo = vi.fn();
  list.scrollBy = vi.fn();
  list.children[1].getBoundingClientRect = () => new DOMRect(150, 0, 140, 175);
  list.scrollLeft = 1050;
  await user.click(next);
  expect(list.scrollBy).toHaveBeenCalledWith({ left: 150 });
  list.scrollLeft = 1150;
  await user.click(next);
  expect(list.scrollTo).toHaveBeenLastCalledWith({ left: 0 });
  list.scrollLeft = 0;
  await user.click(previous);
  expect(list.scrollTo).toHaveBeenLastCalledWith({ left: 1150 });
});
