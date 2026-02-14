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
    updateTask,
    clearCompleted,
    stats,
    isLoading,
    storageStatus,
    storageType,
  } = useTasks();

  if (isLoading) {
    return (
      <div className="app">
        <div className="app-container">
          <div className="loading-screen">
            <div className="loading-spinner"></div>
            <p>Loading your tasks...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1 className="app-title">✓ Task Manager</h1>
          <p className="app-subtitle">Stay organized, get things done</p>
        </header>

        {storageType === 'indexeddb' && storageStatus === 'enabled' && (
          <div className="storage-info success">
            <strong>✓ Enhanced Storage Enabled:</strong> Using IndexedDB for larger capacity storage (50MB+).
            Your tasks are safely persisted.
          </div>
        )}

        {storageStatus !== 'enabled' && (
          <div className={`storage-warning ${storageStatus === 'full' ? 'error' : 'warning'}`}>
            {storageStatus === 'full' ? (
              <>
                <strong>⚠️ Storage Full:</strong> Your browser's storage is full.
                Tasks will be saved in memory only and lost when you close the browser.
              </>
            ) : (
              <>
                <strong>ℹ️ Storage Disabled:</strong> Tasks are being saved in memory only.
                They will be lost when you close the browser.
              </>
            )}
          </div>
        )}

        <AddTask onAdd={addTask} />

        <TaskList
          tasks={tasks}
          filter={filter}
          onFilterChange={setFilter}
          onToggle={toggleTask}
          onDelete={deleteTask}
          onUpdate={updateTask}
          onClearCompleted={clearCompleted}
          stats={stats}
        />
      </div>
    </div>
  );
}

export default App;
