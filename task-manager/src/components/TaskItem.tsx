import { useState } from 'react';
import type { Task, Priority } from '../types/task';
import './TaskItem.css';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
}

// Helper function to format date for datetime-local input
const formatDateForInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export const TaskItem = ({ task, onToggle, onDelete, onUpdate }: TaskItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || '');
  const [editPriority, setEditPriority] = useState<Priority | undefined>(task.priority);
  const [editDueDate, setEditDueDate] = useState(
    task.dueDate ? formatDateForInput(task.dueDate) : ''
  );

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const formatDueDate = (date: Date): string => {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`;
    }
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays <= 7) return `Due in ${diffDays} days`;

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getDueDateStatus = (date: Date): 'overdue' | 'warning' | 'on-track' => {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'overdue';
    if (diffDays <= 3) return 'warning';
    return 'on-track';
  };

  const handleSave = () => {
    if (editTitle.trim()) {
      onUpdate(task.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
        priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate) : undefined,
      });
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate ? formatDateForInput(task.dueDate) : '');
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleCancel();
    }
  };

  if (isEditing) {
    return (
      <div className="task-item task-edit-mode">
        <input
          type="text"
          className="task-edit-input"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <textarea
          className="task-edit-description"
          placeholder="Description (optional)"
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
        />
        <div className="task-edit-extras">
          <div className="extras-row">
            <label className="extras-label">
              Priority:
              <div className="priority-selector">
                <button
                  type="button"
                  className={`priority-btn priority-low ${editPriority === 'low' ? 'active' : ''}`}
                  onClick={() => setEditPriority(editPriority === 'low' ? undefined : 'low')}
                >
                  Low
                </button>
                <button
                  type="button"
                  className={`priority-btn priority-medium ${editPriority === 'medium' ? 'active' : ''}`}
                  onClick={() => setEditPriority(editPriority === 'medium' ? undefined : 'medium')}
                >
                  Medium
                </button>
                <button
                  type="button"
                  className={`priority-btn priority-high ${editPriority === 'high' ? 'active' : ''}`}
                  onClick={() => setEditPriority(editPriority === 'high' ? undefined : 'high')}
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
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                {editDueDate && (
                  <button
                    type="button"
                    className="clear-due-date-btn"
                    onClick={() => setEditDueDate('')}
                    title="Clear due date"
                  >
                    ×
                  </button>
                )}
              </div>
            </label>
          </div>
        </div>
        <div className="task-edit-actions">
          <button className="task-save-btn" onClick={handleSave}>
            Save
          </button>
          <button className="task-cancel-btn" onClick={handleCancel}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`task-item ${task.completed ? 'completed' : ''}`}>
      <div className="task-item-main">
        <input
          type="checkbox"
          className="task-checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          id={`task-${task.id}`}
        />
        <label htmlFor={`task-${task.id}`} className="task-content">
          <div className="task-title">{task.title}</div>
          {task.description && (
            <div className="task-description">{task.description}</div>
          )}
          <div className="task-meta">
            {task.priority && (
              <span className={`task-priority priority-${task.priority}`}>
                {task.priority.toUpperCase()}
              </span>
            )}
            {task.dueDate && !task.completed && (
              <span className={`task-due ${getDueDateStatus(task.dueDate)}`}>
                {formatDueDate(task.dueDate)}
              </span>
            )}
            {task.completed && task.completedAt ? (
              <span className="task-date">
                Completed {formatDate(task.completedAt)}
              </span>
            ) : (
              <span className="task-date">
                Created {formatDate(task.createdAt)}
              </span>
            )}
          </div>
        </label>
        <button
          className="task-edit-btn"
          onClick={() => setIsEditing(true)}
          title="Edit task"
        >
          ✎
        </button>
        <button
          className="task-delete-btn"
          onClick={() => onDelete(task.id)}
          title="Delete task"
        >
          ×
        </button>
      </div>
    </div>
  );
};
