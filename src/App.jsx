import { useEffect, useState } from "react";
import { getToday, getStreak, applyGarminCheck, createHabit } from "./habits";

function App() {
  const [habitName, setHabitName] = useState("");

  const [ranToday, setRanToday] = useState(false);

  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem("habitsMap");

      if (!saved)
        return [
          createHabit("Read"),
          createHabit("Run", "garmin-running"),
          createHabit("Code"),
        ];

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
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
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

    setHabits((prevHabits) => [...prevHabits, createHabit(name)]);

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

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(habits, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `habits-${getToday()}.json`;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => URL.revokeObjectURL(url), 100);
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
      <button type="button" onClick={handleExport}>
        Export
      </button>
    </>
  );
}

export default App;
