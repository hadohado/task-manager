# Task Manager

A clean, modern task management application built with React and TypeScript.

## Features

- ✅ Add tasks with titles and optional descriptions
- 🔍 Filter tasks by status (All, Active, Completed)
- ✓ Mark tasks as complete/incomplete
- 🗑️ Delete tasks
- 🧹 Clear all completed tasks
- 💾 Automatic local storage persistence
- 📱 Responsive design
- 🎨 Modern, gradient UI with smooth animations

## Tech Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Custom Hooks** - Task management logic
- **LocalStorage** - Data persistence
- **CSS3** - Styling with modern features

## Project Structure

```
src/
├── components/
│   ├── AddTask.tsx       # Task input form
│   ├── AddTask.css       # Form styling
│   ├── TaskItem.tsx      # Individual task component
│   ├── TaskItem.css      # Task item styling
│   ├── TaskList.tsx      # Task list with filters
│   └── TaskList.css      # Task list styling
├── hooks/
│   └── useTasks.ts       # Custom hook for task management
├── types/
│   └── task.ts           # TypeScript type definitions
├── App.tsx               # Main app component
├── App.css               # App-level styling
└── main.tsx              # Entry point
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The app will be available at http://localhost:5173

### Build

Build for production:

```bash
npm run build
```

The built files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## TypeScript Types

### Task Interface

```typescript
interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: Date;
  completedAt?: Date;
}
```

### TaskFilter Type

```typescript
type TaskFilter = 'all' | 'active' | 'completed';
```

## Custom Hook API

The `useTasks` hook provides:

- `tasks` - Filtered task array
- `allTasks` - All tasks (unfiltered)
- `filter` - Current filter state
- `setFilter` - Update filter
- `addTask(title, description?)` - Add new task
- `toggleTask(id)` - Toggle completion status
- `deleteTask(id)` - Remove task
- `updateTask(id, updates)` - Update task properties
- `clearCompleted()` - Remove all completed tasks
- `stats` - Task statistics (total, active, completed)

## License

MIT
