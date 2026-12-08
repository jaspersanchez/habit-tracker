import { expect, test } from "vitest";
import {
  getStreak,
  applyGarminCheck,
  createHabit,
  migrateHabit,
} from "./habits";

const today = "2026-12-04";

const garminHabit = {
  id: "1",
  name: "Run",
  source: "garmin-running",
  completedDates: [],
  garminCheckedDates: [],
};

test("no dates gives a streak of 0", () => {
  expect(getStreak([], today)).toBe(0);
});

test("done today and yesterday gives a streak of 2", () => {
  expect(getStreak(["2026-12-04", "2026-12-03"], today)).toBe(2);
});

test("a gap in the middle stops the streak at 2", () => {
  expect(
    getStreak(["2026-12-04", "2026-12-03", "2026-11-31", "2026-11-30"], today),
  ).toBe(2);
});

test("not done today yet, but done yesterday and the day before", () => {
  expect(getStreak(["2026-12-03", "2026-12-02"], today)).toBe(2);
});

test("a Garmin habit, ranToday: true, and garminCheckedDates already has today", () => {
  const habit = { ...garminHabit, garminCheckedDates: [today] };

  const result = applyGarminCheck(habit, true, today);

  expect(result).toBe(habit);
});

test("adds today to both lists when Garmin sees a run", () => {
  const habit = { ...garminHabit };

  const result = applyGarminCheck(habit, true, today);

  expect(result).toEqual({
    ...habit,
    completedDates: [today],
    garminCheckedDates: [today],
  });
});

test("nothing changes when source is null and ranToday is true", () => {
  const habit = { ...garminHabit, source: null };

  const result = applyGarminCheck(habit, true, today);

  expect(result).toBe(habit);
});

test("nothing should change when ranToday is false", () => {
  const result = applyGarminCheck(garminHabit, false, today);

  expect(result).toBe(garminHabit);
});

test("creates a habit with empty date lists", () => {
  const habit = createHabit("Read");

  expect(habit).toEqual({
    id: expect.any(String),
    name: "Read",
    source: null,
    completedDates: [],
    garminCheckedDates: [],
  });
});

test("two habits must not share an id", () => {
  const habit1 = createHabit("Code");
  const habit2 = createHabit("Code");

  expect(habit1.id).not.toBe(habit2.id);
});

test("habit gets [today] when old habit isDone is true", () => {
  const oldHabit = { id: "1", name: "Read", isDone: true };

  const migratedHabit = migrateHabit(oldHabit, today);

  expect(migratedHabit.completedDates).toEqual([today]);
});

test("a habit that is already new keeps its dates", () => {
  const habit = {
    id: "1",
    name: "Read",
    source: null,
    completedDates: ["2026-12-03"],
    garminCheckedDates: ["2026-12-03"],
  };

  expect(migrateHabit(habit, today)).toEqual(habit);
});

test("does not change the habit it receives", () => {
  const oldHabit = { id: "1", name: "Read", isDone: true };
  const copy = structuredClone(oldHabit);

  migrateHabit(oldHabit, today);

  expect(oldHabit).toEqual(copy);
});

test("gives an empty list when old habit isDone is false", () => {
  const oldHabit = { id: "1", name: "Read", isDone: false };

  const migrated = migrateHabit(oldHabit, today);

  expect(migrated.completedDates).toEqual([]);
});
