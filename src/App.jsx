import { useEffect, useState } from "react";

const getToday = () => new Date().toLocaleDateString("en-CA");

const getDateDaysAgo = (from, num) => {
  const [year, month, day] = from.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - num);
  return date.toLocaleDateString("en-CA");
};

const getStreak = (completedDates = [], today = getToday()) => {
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

const applyGarminCheck = (habit, ranToday, today) => {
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

function App() {
  const [habitName, setHabitName] = useState("");

  const [ranToday, setRanToday] = useState(false);

  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem("habitsMap");

      if (!saved) return [];

      // TODO: Rework this migration part and then work on the garmin auto run checking next

      const habits = Object.values(JSON.parse(saved)).map((habit) => {
        const migrated = { ...habit };

        if (!Object.hasOwn(migrated, "completedDates")) {
          migrated.completedDates =
            migrated.isDone === true ? [getToday()] : [];
        }

        if (!Object.hasOwn(migrated, "source")) {
          migrated.source =
            migrated.name.toLowerCase() === "run" ? "garmin-running" : null;
        }

        if (!Object.hasOwn(migrated, "garminCheckedDates")) {
          migrated.garminCheckedDates = [];
        }

        return migrated;
      });

      return habits;
    } catch (error) {
      console.error("Failed to parse localStorage:", error);
      return [];
    }
  });

  useEffect(() => {
    fetch("/api/garmin/activities")
      .then((res) => res.json())
      .then((data) => {
        const today = getToday();

        setRanToday(data.ranToday);
        setHabits((prevHabits) =>
          prevHabits.map((prevHabit) =>
            applyGarminCheck(prevHabit, data.ranToday, today),
          ),
        );
      })
      .catch((error) => console.error("Request failed:", error));
  }, []);

  useEffect(() => {
    const storedHabits = Object.fromEntries(
      habits.map((habit) => [habit.id, habit]),
    );

    localStorage.setItem("habitsMap", JSON.stringify(storedHabits));
  }, [habits]);

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const name = habitName.trim();

    if (name === "") return;

    setHabits((prevHabits) => [
      ...prevHabits,
      { id: crypto.randomUUID(), name, completedDates: [] },
    ]);

    setHabitName("");
  };

  const handleDeleteHabit = (id) => {
    setHabits((prevHabits) => prevHabits.filter((habit) => habit.id !== id));
  };

  const toggleToday = (id) => {
    const today = getToday();

    setHabits((prevHabits) =>
      prevHabits.map((prevHabit) => {
        if (prevHabit.id !== id) return prevHabit;
        const isDone = prevHabit.completedDates.includes(today);
        return {
          ...prevHabit,
          completedDates: isDone
            ? prevHabit.completedDates.filter((date) => date !== today)
            : [...prevHabit.completedDates, today],
        };
      }),
    );
  };

  return (
    <>
      <h1>Habit Tracker</h1>
      <ul>
        {habits.map((habit) => {
          const streakCount = getStreak(habit.completedDates);

          return (
            <li key={habit.id}>
              <input
                type="checkbox"
                checked={habit.completedDates.includes(getToday())}
                onChange={() => toggleToday(habit.id)}
              />
              {habit.name}
              {streakCount ? `🔥 ${streakCount}` : ""}
              {habit.source === "garmin-running" &&
                ranToday &&
                "🏃 Garmin saw a run"}
              <button onClick={() => handleDeleteHabit(habit.id)}>
                Delete
              </button>
            </li>
          );
        })}
      </ul>
      <form onSubmit={handleFormSubmit} method="post">
        <input
          type="text"
          name="habit"
          value={habitName}
          onChange={(e) => setHabitName(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
    </>
  );
}

export default App;
