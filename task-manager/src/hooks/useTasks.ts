import { useState, useEffect, useCallback } from 'react';
import type { Task, TaskFilter, Priority } from '../types/task';
import * as db from '../utils/database';
import { migrateFromLocalStorage, cleanupOldStorage } from '../utils/migrate';

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [storageStatus, setStorageStatus] = useState<'enabled' | 'disabled' | 'full'>('enabled');
  const [storageType, setStorageType] = useState<'indexeddb' | 'localstorage' | 'memory'>('memory');

  // Load tasks from database on mount
  useEffect(() => {
    const loadTasks = async () => {
      try {
        // First, try to migrate existing tasks from old localStorage format
        const migrationResult = await migrateFromLocalStorage();

        if (migrationResult.success && migrationResult.migratedCount > 0) {
          console.log(`Migrated ${migrationResult.migratedCount} tasks from localStorage to SQLite`);
          // Clean up old storage after a brief delay to ensure migration was successful
          setTimeout(() => cleanupOldStorage(), 2000);
        }

        // Load all tasks from database
        const loadedTasks = await db.getAllTasks();
        setTasks(loadedTasks);

        // Get storage information
        const storageInfo = await db.getStorageInfo();
        setStorageType(storageInfo.type);
        setStorageStatus(storageInfo.enabled ? 'enabled' : 'disabled');

        console.log(`Storage: ${storageInfo.type.toUpperCase()}`, storageInfo);
      } catch (error) {
        console.error('Failed to load tasks:', error);
        setStorageStatus('disabled');
        setStorageType('memory');
      } finally {
        setIsLoading(false);
      }
    };

    loadTasks();
  }, []);

  const addTask = useCallback(async (
    title: string,
    description?: string,
    priority?: Priority,
    dueDate?: Date
  ) => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      description,
      completed: false,
      createdAt: new Date(),
      priority,
      dueDate,
    };

    try {
      await db.addTask(newTask);
      setTasks((prev) => [newTask, ...prev]);

      // Check storage status after adding
      if (!db.isStorageEnabled()) {
        setStorageStatus('full');
      }
    } catch (error) {
      console.error('Failed to add task:', error);
      // Still add to local state even if DB fails (in-memory mode)
      setTasks((prev) => [newTask, ...prev]);
      setStorageStatus('disabled');
    }
  }, []);

  const toggleTask = useCallback(async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const updates = {
      completed: !task.completed,
      completedAt: !task.completed ? new Date() : undefined,
    };

    try {
      await db.updateTask(id, updates);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, ...updates } : task
        )
      );
    } catch (error) {
      console.error('Failed to toggle task:', error);
      // Still update local state even if DB fails
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, ...updates } : task
        )
      );
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id: string) => {
    try {
      await db.deleteTask(id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
    } catch (error) {
      console.error('Failed to delete task:', error);
      // Still delete from local state even if DB fails
      setTasks((prev) => prev.filter((task) => task.id !== id));
    }
  }, []);

  const updateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    try {
      await db.updateTask(id, updates);
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, ...updates } : task))
      );
    } catch (error) {
      console.error('Failed to update task:', error);
      // Still update local state even if DB fails
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, ...updates } : task))
      );
    }
  }, []);

  const clearCompleted = useCallback(async () => {
    try {
      await db.deleteCompletedTasks();
      setTasks((prev) => prev.filter((task) => !task.completed));
    } catch (error) {
      console.error('Failed to clear completed tasks:', error);
      // Still clear from local state even if DB fails
      setTasks((prev) => prev.filter((task) => !task.completed));
    }
  }, []);

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  const stats = {
    total: tasks.length,
    active: tasks.filter((t) => !t.completed).length,
    completed: tasks.filter((t) => t.completed).length,
  };

  return {
    tasks: filteredTasks,
    allTasks: tasks,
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
  };
};
