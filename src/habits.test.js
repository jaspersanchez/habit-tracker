import { expect, test } from "vitest";
import {
  getStreak,
  applyGarminCheck,
  createHabit,
  migrateHabit,
  mergeHabits,
  isValidImport,
  toggleDate,
  getLastDays,
  getWeekdayLabel,
} from "./habits";

const today = "2026-12-04";

const garminHabit = {
  id: "1",
  name: "Run",
  source: "garmin-running",
  completedDates: [],
  garminCheckedDates: [],
};

const existingRead = {
  id: "read-1",
  name: "Read",
  source: null,
  completedDates: ["2026-12-01", "2026-12-02"],
  garminCheckedDates: [],
};

const existingRun = {
  id: "run-1",
  name: "Run",
  source: "garmin-running",
  completedDates: ["2026-12-03"],
  garminCheckedDates: ["2026-12-03"],
};

// Same id as existingRead: one overlapping date, one new date, a different name
const importedRead = {
  id: "read-1",
  name: "Reading",
  source: null,
  completedDates: ["2026-12-02", "2026-12-04"],
  garminCheckedDates: [],
};

// Same id as existingRun: the stamp and tick lists differ
const importedRun = {
  id: "run-1",
  name: "Run",
  source: "garmin-running",
  completedDates: [],
  garminCheckedDates: ["2026-12-03", "2026-12-04"],
};

// An id that does not exist yet
const importedCode = {
  id: "code-1",
  name: "Code",
  source: null,
  completedDates: ["2026-12-04"],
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

test("combines dates once for the same habit", () => {
  const result = mergeHabits([existingRead], [importedRead]);

  expect(result[0].completedDates).toEqual([
    "2026-12-01",
    "2026-12-02",
    "2026-12-04",
  ]);
});

test("adds a habit that is only in the file", () => {
  const result = mergeHabits([existingRead], [importedCode]);

  expect(result).toHaveLength(2);
  expect(result[1].id).toBe("code-1");
});

test("combines garminCheckedDates for the same habit", () => {
  const result = mergeHabits([existingRun], [importedRun]);

  expect(result[0].garminCheckedDates).toEqual(["2026-12-03", "2026-12-04"]);
});

test("keeps the existing name when the file has a different one", () => {
  const result = mergeHabits([existingRead], [importedRead]);

  expect(result[0].name).toBe("Read");
});

test("merging the same file twice gives the same result as once", () => {
  const existing = [existingRead, existingRun];
  const imported = [importedRead, importedRun, importedCode];

  const once = mergeHabits(existing, imported);

  const twice = mergeHabits(once, imported);

  expect(twice).toEqual(once);
});

test("does not change the lists it receives", () => {
  const existing = [existingRead, existingRun];
  const imported = [importedRead, importedRun, importedCode];

  const existingCopy = structuredClone(existing);
  const importedCopy = structuredClone(imported);

  mergeHabits(existing, imported);

  expect(existing).toEqual(existingCopy);
  expect(imported).toEqual(importedCopy);
});

test("accepts a list of habits with string id and name", () => {
  expect(isValidImport([{ id: "1", name: "Read" }])).toBe(true);
});

test("does accept empty array", () => {
  expect(isValidImport([])).toBe(true);
});

test("rejects a list that has null in it", () => {
  expect(isValidImport([null])).toBe(false);
});

test("accepts string values of id and name", () => {
  expect(isValidImport([{ id: "1", name: "Read" }])).toBe(true);
});

test("rejects a habit with incorrect data type", () => {
  expect(isValidImport([{ id: 1, name: "Read" }])).toBe(false);
});

test("adds a date that is not in the list", () => {
  const result = toggleDate([existingRead], "read-1", "2026-12-05");

  expect(result[0].completedDates).toEqual([
    "2026-12-01",
    "2026-12-02",
    "2026-12-05",
  ]);
});

test("removes a date that is already exist in the list", () => {
  const result = toggleDate([existingRead], "read-1", "2026-12-02");

  expect(result[0].completedDates).toEqual(["2026-12-01"]);
});

test("leaves other habits untouched", () => {
  const result = toggleDate(
    [existingRead, existingRun],
    "read-1",
    "2026-12-05",
  );

  // result[1] should be the same object as existingRun
  expect(result[1]).toBe(existingRun);
});

test("lists the last days, newest first", () => {
  expect(getLastDays("2026-12-14", 3)).toEqual([
    "2026-12-14",
    "2026-12-13",
    "2026-12-12",
  ]);
});

test("goes back across a month change", () => {
  expect(getLastDays("2026-12-01", 3)).toEqual([
    "2026-12-01",
    "2026-11-30",
    "2026-11-29",
  ]);
});

test("gives the short weekday name for a date", () => {
  expect(getWeekdayLabel("2026-12-14")).toBe("Mon");
  expect(getWeekdayLabel("2026-12-15")).toBe("Tue");
});

test("gives the right weekday at a month change", () => {
  expect(getWeekdayLabel("2026-11-30")).toBe("Mon");
  expect(getWeekdayLabel("2026-12-01")).toBe("Tue");
});
