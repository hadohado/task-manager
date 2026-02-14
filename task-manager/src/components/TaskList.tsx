import type { Task, TaskFilter } from '../types/task';
import { TaskItem } from './TaskItem';
import './TaskList.css';

interface TaskListProps {
  tasks: Task[];
  filter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onClearCompleted: () => void;
  stats: {
    total: number;
    active: number;
    completed: number;
  };
}

export const TaskList = ({
  tasks,
  filter,
  onFilterChange,
  onToggle,
  onDelete,
  onUpdate,
  onClearCompleted,
  stats,
}: TaskListProps) => {
  return (
    <div className="task-list">
      <div className="task-filters">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => onFilterChange('all')}
        >
          All <span className="filter-count">{stats.total}</span>
        </button>
        <button
          className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
          onClick={() => onFilterChange('active')}
        >
          Active <span className="filter-count">{stats.active}</span>
        </button>
        <button
          className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => onFilterChange('completed')}
        >
          Completed <span className="filter-count">{stats.completed}</span>
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          {filter === 'all' && '📝 No tasks yet. Add one to get started!'}
          {filter === 'active' && '✨ No active tasks. Great job!'}
          {filter === 'completed' && '🎯 No completed tasks yet.'}
        </div>
      ) : (
        <div className="tasks-container">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggle}
              onDelete={onDelete}
              onUpdate={onUpdate}
            />
          ))}
        </div>
      )}

      {stats.completed > 0 && (
        <div className="task-actions">
          <button className="clear-completed-btn" onClick={onClearCompleted}>
            Clear Completed ({stats.completed})
          </button>
        </div>
      )}
    </div>
  );
};
