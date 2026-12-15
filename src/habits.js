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

const union = (a, b) => Array.from(new Set([...a, ...b]));

export const mergeHabits = (existingHabits, importedHabits) => {
  const mergedById = new Map(
    existingHabits.map((existingHabit) => [existingHabit.id, existingHabit]),
  );

  for (const imported of importedHabits) {
    const habit = migrateHabit(imported);
    const existing = mergedById.get(habit.id);

    if (existing) {
      mergedById.set(habit.id, {
        ...existing,
        completedDates: union(existing.completedDates, habit.completedDates),
        garminCheckedDates: union(
          existing.garminCheckedDates,
          habit.garminCheckedDates,
        ),
      });
    } else {
      mergedById.set(habit.id, habit);
    }
  }

  return Array.from(mergedById.values());
};

export const isValidImport = (data) => {
  if (!Array.isArray(data)) return false;

  return data.every((item) => {
    return (
      item !== null &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.name === "string"
    );
  });
};

export const toggleDate = (habits, id, date) =>
  habits.map((habit) => {
    if (habit.id !== id) return habit;
    const isDone = habit.completedDates.includes(date);
    return {
      ...habit,
      completedDates: isDone
        ? habit.completedDates.filter((completedDate) => completedDate !== date)
        : [...habit.completedDates, date],
    };
  });

export const getLastDays = (today, count) =>
  Array.from({ length: count }, (_, i) => getDateDaysAgo(today, i));

export const getWeekdayLabel = (date) => {
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(year, month - 1, day);

  return d.toLocaleDateString("en-US", { weekday: "short" });
};
