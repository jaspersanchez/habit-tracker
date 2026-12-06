import { expect, test } from "vitest";
import { getStreak } from "./habits";

test("no dates gives a streak of 0", () => {
  expect(getStreak([], "2026-12-04")).toBe(0);
});

test("done today and yesterday gives a streak of 2", () => {
  expect(getStreak(["2026-12-04", "2026-12-03"], "2026-12-04")).toBe(2);
});

test("a gap in the middle stops the streak at 2", () => {
  expect(
    getStreak(
      ["2026-12-04", "2026-12-03", "2026-11-31", "2026-11-30"],
      "2026-12-04",
    ),
  ).toBe(2);
});
