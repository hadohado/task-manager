import { useTasks } from './hooks/useTasks';
import { AddTask } from './components/AddTask';
import { TaskList } from './components/TaskList';
import './App.css';

function App() {
  const {
    tasks,
    filter,
    setFilter,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
    stats,
  } = useTasks();

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1 className="app-title">✓ Task Manager</h1>
          <p className="app-subtitle">Stay organized, get things done</p>
        </header>

        <AddTask onAdd={addTask} />

        <TaskList
          tasks={tasks}
          filter={filter}
          onFilterChange={setFilter}
          onToggle={toggleTask}
          onDelete={deleteTask}
          onClearCompleted={clearCompleted}
          stats={stats}
        />
      </div>
    </div>
  );
}

export default App;
