import { useState } from "react";

function App() {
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
    </>
  );
}

export default App;
