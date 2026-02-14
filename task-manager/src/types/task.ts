export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: Date;
  completedAt?: Date;
  priority?: Priority;
  dueDate?: Date;
}

export type TaskFilter = 'all' | 'active' | 'completed';
