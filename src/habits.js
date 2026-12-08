export const getToday = () => new Date().toLocaleDateString("en-CA");

export const getDateDaysAgo = (from, num) => {
  const [year, month, day] = from.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - num);
  return date.toLocaleDateString("en-CA");
};

export const getStreak = (completedDates = [], today = getToday()) => {
  const doneDates = new Set(completedDates);
  let streakCount = 0;
  let previousDay = getDateDaysAgo(today, 1);

  if (!completedDates) return 0;

  while (doneDates.has(previousDay)) {
    streakCount = streakCount + 1;
    previousDay = getDateDaysAgo(today, streakCount + 1);
  }

  if (doneDates.has(today)) streakCount = streakCount + 1;

  return streakCount;
};

export const applyGarminCheck = (habit, ranToday, today) => {
  if (habit.source !== "garmin-running") return habit;
  if (!ranToday) return habit;
  if (habit.garminCheckedDates.includes(today)) return habit;

  return {
    ...habit,
    completedDates: habit.completedDates.includes(today)
      ? habit.completedDates
      : [...habit.completedDates, today],
    garminCheckedDates: [...habit.garminCheckedDates, today],
  };
};

export const createHabit = (name, source = null) => {
  return {
    id: crypto.randomUUID(),
    name,
    source,
    completedDates: [],
    garminCheckedDates: [],
  };
};

export const migrateHabit = (habit, today = getToday()) => {
  const migrated = { ...habit };

  if (!Object.hasOwn(migrated, "completedDates")) {
    migrated.completedDates = migrated.isDone === true ? [today] : [];
  }

  if (!Object.hasOwn(migrated, "source")) {
    migrated.source =
      migrated.name.toLowerCase() === "run" ? "garmin-running" : null;
  }

  if (!Object.hasOwn(migrated, "garminCheckedDates")) {
    migrated.garminCheckedDates = [];
  }

  return migrated;
};

export const mergeHabits = (existingHabits, importedHabits) => {};
