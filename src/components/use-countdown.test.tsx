// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { Activity } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { formatCountdown, useCountdown } from "./use-countdown";

function Countdown() {
  const [seconds, start] = useCountdown();
  return <button onClick={() => start(90)}>{seconds}</button>;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("counts down once a second", async () => {
  render(<Countdown />);
  const button = screen.getByRole("button");
  expect(button.textContent).toBe("0");
  act(() => button.click());
  expect(button.textContent).toBe("90");
  for (let i = 0; i < 30; i++) act(() => vi.advanceTimersByTime(1000));
  expect(button.textContent).toBe("60");
});

it("catches up after being hidden, when its effects were paused", async () => {
  // A cached route is hidden like this when you navigate away from it.
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <Countdown />
    </Activity>
  );
  const { rerender } = render(page("visible"));
  act(() => screen.getByRole("button").click());
  rerender(page("hidden"));
  act(() => vi.advanceTimersByTime(60_000));
  rerender(page("visible"));
  act(() => vi.advanceTimersByTime(0));
  expect(screen.getByRole("button").textContent).toBe("30");
});

it("formats seconds and minutes", () => {
  expect(formatCountdown(42)).toBe("42s");
  expect(formatCountdown(312)).toBe("5:12");
});
