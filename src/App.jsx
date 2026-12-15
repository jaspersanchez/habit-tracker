import { useEffect, useState } from "react";
import "./App.css";
import {
  getToday,
  getStreak,
  applyGarminCheck,
  createHabit,
  migrateHabit,
  isValidImport,
  mergeHabits,
  toggleDate,
  getLastDays,
  getWeekdayLabel,
} from "./habits";

function App() {
  const [habitName, setHabitName] = useState("");

  const [ranToday, setRanToday] = useState(false);

  const [importMessage, setImportMessage] = useState("");

  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem("habitsMap");

      if (!saved)
        return [
          createHabit("Read"),
          createHabit("Run", "garmin-running"),
          createHabit("Code"),
        ];

      const habits = Object.values(JSON.parse(saved)).map((habit) =>
        migrateHabit(habit),
      );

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

  // Save habits to localStorage
  useEffect(() => {
    const storedHabits = Object.fromEntries(
      habits.map((habit) => [habit.id, habit]),
    );

    const previous = localStorage.getItem("habitsMap");

    if (previous && previous !== "{}")
      localStorage.setItem("habitsMap.backup", previous);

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

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const text = await file.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      setImportMessage("This is not a valid JSON file");
      return;
    }

    if (!isValidImport(data)) {
      setImportMessage("This file is not a habits backup");
      return;
    }

    setHabits((prevHabits) => mergeHabits(prevHabits, data));
    e.target.value = "";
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
                onChange={() =>
                  setHabits((prevHabits) =>
                    toggleDate(prevHabits, habit.id, getToday()),
                  )
                }
              />
              {habit.name}
              <div className="week">
                {[
                  ...getLastDays(getToday(), 7)
                    .reverse()
                    .map((date) => (
                      <label key={date} className="day">
                        <span>{getWeekdayLabel(date)}</span>
                        <input
                          key={date}
                          type="checkbox"
                          title={date}
                          checked={habit.completedDates.includes(date)}
                          onChange={() =>
                            setHabits((prevHabits) =>
                              toggleDate(prevHabits, habit.id, date),
                            )
                          }
                        />
                      </label>
                    )),
                ]}
              </div>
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
      <p>Import Habits:</p>
      <input type="file" accept=".json" onChange={handleImport} />
      {importMessage && <p>{importMessage}</p>}
    </>
  );
}

export default App;
