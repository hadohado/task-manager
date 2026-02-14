import { useState, type FormEvent } from 'react';
import type { Priority } from '../types/task';
import './AddTask.css';

interface AddTaskProps {
  onAdd: (title: string, description?: string, priority?: Priority, dueDate?: Date) => void;
}

export const AddTask = ({ onAdd }: AddTaskProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDescription, setShowDescription] = useState(false);
  const [priority, setPriority] = useState<Priority | undefined>(undefined);
  const [dueDate, setDueDate] = useState('');
  const [showExtras, setShowExtras] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onAdd(
        title.trim(),
        description.trim() || undefined,
        priority,
        dueDate ? new Date(dueDate) : undefined
      );
      setTitle('');
      setDescription('');
      setPriority(undefined);
      setDueDate('');
      setShowDescription(false);
      setShowExtras(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setShowDescription(false);
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSubmit(e as unknown as FormEvent);
    }
  };

  return (
    <form className="add-task" onSubmit={handleSubmit}>
      <div className="add-task-main">
        <input
          type="text"
          className="add-task-input"
          placeholder="Add a new task..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <button
          type="button"
          className="add-task-toggle-btn"
          onClick={() => setShowDescription(!showDescription)}
          title={showDescription ? 'Hide description' : 'Add description'}
        >
          {showDescription ? '−' : '+'}
        </button>
        <button
          type="button"
          className="add-task-toggle-btn"
          onClick={() => setShowExtras(!showExtras)}
          title={showExtras ? 'Hide priority/due date' : 'Add priority/due date'}
        >
          ⚙
        </button>
        <button type="submit" className="add-task-btn" disabled={!title.trim()}>
          Add
        </button>
      </div>
      {showDescription && (
        <textarea
          className="add-task-description"
          placeholder="Add description (optional)... Press Ctrl+Enter to submit, Esc to hide"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
        />
      )}
      {showExtras && (
        <div className="add-task-extras">
          <div className="extras-row">
            <label className="extras-label">
              Priority:
              <div className="priority-selector">
                <button
                  type="button"
                  className={`priority-btn priority-low ${priority === 'low' ? 'active' : ''}`}
                  onClick={() => setPriority(priority === 'low' ? undefined : 'low')}
                >
                  Low
                </button>
                <button
                  type="button"
                  className={`priority-btn priority-medium ${priority === 'medium' ? 'active' : ''}`}
                  onClick={() => setPriority(priority === 'medium' ? undefined : 'medium')}
                >
                  Medium
                </button>
                <button
                  type="button"
                  className={`priority-btn priority-high ${priority === 'high' ? 'active' : ''}`}
                  onClick={() => setPriority(priority === 'high' ? undefined : 'high')}
                >
                  High
                </button>
              </div>
            </label>
          </div>
          <div className="extras-row">
            <label className="extras-label">
              Due date:
              <div className="due-date-input-wrapper">
                <input
                  type="datetime-local"
                  className="due-date-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
                {dueDate && (
                  <button
                    type="button"
                    className="clear-due-date-btn"
                    onClick={() => setDueDate('')}
                    title="Clear due date"
                  >
                    ×
                  </button>
                )}
              </div>
            </label>
          </div>
        </div>
      )}
    </form>
  );
};
