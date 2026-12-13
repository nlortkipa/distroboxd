import { describe, expect, it } from "vitest";

import {
  formatDay,
  formatRange,
  isCalendarDate,
  timeAgo,
  utcDate,
} from "./dates";
import { avatarUrl } from "./people";
import { isUuid, readText } from "./problem";
import { formatAverage, isRating, ratingLabel } from "./ratings";

describe("dates", () => {
  it("accepts only real calendar dates", () => {
    expect(isCalendarDate("2024-02-29")).toBe(true);
    expect(isCalendarDate("2023-02-29")).toBe(false);
    expect(isCalendarDate("2024-2-1")).toBe(false);
    expect(isCalendarDate(20240101)).toBe(false);
  });

  it("formats days, ranges and relative times", () => {
    const now = new Date("2026-06-15T12:00:00Z");
    expect(utcDate(now)).toBe("2026-06-15");
    expect(utcDate(now, 1)).toBe("2026-06-16");
    expect(formatDay("2024-03-05")).toBe("Mar 5, 2024");
    expect(formatRange("2024-03-05", null)).toBe("Mar 5, 2024 – now");
    expect(timeAgo(new Date(now.getTime() - 30_000), now)).toBe("just now");
    expect(timeAgo(new Date(now.getTime() - 5 * 60_000), now)).toBe("5m ago");
    expect(timeAgo(new Date(now.getTime() - 3 * 3600_000), now)).toBe("3h ago");
    expect(timeAgo(new Date(now.getTime() - 2 * 86_400_000), now)).toBe(
      "2d ago",
    );
    expect(timeAgo(new Date("2026-01-02T00:00:00Z"), now)).toBe("Jan 2, 2026");
  });
});

describe("ratings", () => {
  it("labels half stars", () => {
    expect(ratingLabel(1)).toBe("½ stars");
    expect(ratingLabel(2)).toBe("1 star");
    expect(ratingLabel(7)).toBe("3½ stars");
    expect(ratingLabel(10)).toBe("5 stars");
    expect(formatAverage(8.6)).toBe("4.3");
  });

  it("accepts whole numbers from 1 to 10", () => {
    expect([0, 1, 10, 11, 5.5, "5"].map(isRating)).toEqual([
      false,
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});

describe("input helpers", () => {
  it("reads trimmed text with limits", () => {
    expect(readText({ a: " hi " }, "a", { label: "A", max: 5 })).toEqual({
      ok: true,
      value: "hi",
    });
    expect(readText({}, "a", { label: "A", max: 5 })).toEqual({
      ok: true,
      value: "",
    });
    expect(
      readText({}, "a", { label: "Name", max: 5, required: true }),
    ).toMatchObject({
      error: "Enter name.",
      field: "a",
    });
    expect(readText({ a: "🐧🐧" }, "a", { label: "A", max: 2 })).toMatchObject({
      ok: true,
    });
    expect(readText({ a: "abc" }, "a", { label: "A", max: 2 })).toMatchObject({
      status: 400,
    });
    expect(readText({ a: 1 }, "a", { label: "A", max: 2 })).toMatchObject({
      status: 400,
    });
  });

  it("checks UUIDs and builds avatar URLs", () => {
    expect(isUuid("00000000-0000-4000-8000-000000000000")).toBe(true);
    expect(isUuid("1; drop table")).toBe(false);
    expect(avatarUrl("u1", null)).toBeNull();
    expect(avatarUrl("u1", new Date(5))).toBe("/api/avatars/u1?v=5");
  });
});
