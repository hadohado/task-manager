import { useState, type FormEvent } from 'react';
import './AddTask.css';

interface AddTaskProps {
  onAdd: (title: string, description?: string) => void;
}

export const AddTask = ({ onAdd }: AddTaskProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDescription, setShowDescription] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onAdd(title.trim(), description.trim() || undefined);
      setTitle('');
      setDescription('');
      setShowDescription(false);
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
    </form>
  );
};
