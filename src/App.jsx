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

function App() {
  const [habitName, setHabitName] = useState("");
  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem("habitsMap");

      if (!saved) return [];

      const habits = Object.values(JSON.parse(saved)).map((habit) => {
        if (Object.hasOwn(habit, "completedDates")) return habit;
        if (habit["isDone"] && habit["isDone"] === true) {
          habit["completedDates"] = [getToday()];
        } else {
          habit["completedDates"] = [];
        }
        return habit;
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
      .then((data) => console.log(data))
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
