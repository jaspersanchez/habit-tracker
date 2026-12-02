import { useEffect, useState } from "react";

function App() {
  const [habitName, setHabitName] = useState("");

  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem("habitsMap");

      if (!saved) return {};

      return Object.values(JSON.parse(saved));
    } catch (error) {
      console.error("Failed to parse localStorage:", error);
      return {};
    }
  });

  useEffect(() => {
    const storedHabits = Object.fromEntries(
      habits.map((habit) => [habit.id, habit]),
    );

    localStorage.setItem("habitsMap", JSON.stringify(storedHabits));
  }, [habits]);

  useEffect(() => {}, []);

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const name = habitName.trim();

    if (name === "") return;

    setHabits((prevHabits) => [
      ...prevHabits,
      { id: crypto.randomUUID(), name, isDone: false },
    ]);

    setHabitName("");
  };

  const handleDeleteHabit = (id) => {
    setHabits((prevHabits) => prevHabits.filter((habit) => habit.id !== id));
  };

  return (
    <>
      <h1>Habit Tracker</h1>
      <ul>
        {habits.map((habit) => (
          <li key={habit.id}>
            <input
              type="checkbox"
              checked={habit.isDone}
              onChange={() =>
                setHabits((prevHabits) =>
                  prevHabits.map((prevHabit) =>
                    prevHabit.id === habit.id
                      ? { ...habit, isDone: !prevHabit.isDone }
                      : prevHabit,
                  ),
                )
              }
            />
            {habit.name}
            <button onClick={() => handleDeleteHabit(habit.id)}>Delete</button>
          </li>
        ))}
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
