import { useState } from "react";

function App() {
  const [habit, setHabit] = useState("");
  const [habits, setHabits] = useState([
    {
      id: 1,
      name: "Read",
      isDone: false,
    },
    {
      id: 2,
      name: "Run",
      isDone: true,
    },
    {
      id: 3,
      name: "Code",
      isDone: false,
    },
  ]);

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const name = habit.trim();

    if (name === "") return;

    setHabits((prevHabits) => [
      ...prevHabits,
      { id: crypto.randomUUID(), name, isDone: false },
    ]);

    setHabit("");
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
          </li>
        ))}
      </ul>
      <form onSubmit={handleFormSubmit} method="post">
        <input
          type="text"
          name="habit"
          value={habit}
          onChange={(e) => setHabit(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
    </>
  );
}

export default App;
