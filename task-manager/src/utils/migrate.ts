import type { Task } from '../types/task';
import * as db from './database';

const OLD_STORAGE_KEY = 'taskManager_tasks';
const MIGRATION_FLAG_KEY = 'taskManager_migrated';

/**
 * Migrate tasks from old localStorage JSON format to SQLite database
 */
export const migrateFromLocalStorage = async (): Promise<{
  success: boolean;
  migratedCount: number;
  error?: string;
}> => {
  // Check if already migrated
  try {
    const alreadyMigrated = localStorage.getItem(MIGRATION_FLAG_KEY);
    if (alreadyMigrated === 'true') {
      return { success: true, migratedCount: 0 };
    }
  } catch {
    // localStorage not available
    return { success: false, migratedCount: 0, error: 'localStorage not available' };
  }

  try {
    // Try to get old tasks from localStorage
    const oldTasksJson = localStorage.getItem(OLD_STORAGE_KEY);

    if (!oldTasksJson) {
      // No old tasks to migrate
      localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
      return { success: true, migratedCount: 0 };
    }

    // Parse old tasks
    const oldTasks = JSON.parse(oldTasksJson);

    if (!Array.isArray(oldTasks) || oldTasks.length === 0) {
      localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
      return { success: true, migratedCount: 0 };
    }

    // Convert and migrate each task
    let migratedCount = 0;
    for (const oldTask of oldTasks) {
      try {
        const task: Task = {
          id: oldTask.id,
          title: oldTask.title,
          description: oldTask.description || undefined,
          completed: oldTask.completed || false,
          createdAt: new Date(oldTask.createdAt),
          completedAt: oldTask.completedAt ? new Date(oldTask.completedAt) : undefined,
          priority: oldTask.priority || undefined,
          dueDate: oldTask.dueDate ? new Date(oldTask.dueDate) : undefined,
        };

        await db.addTask(task);
        migratedCount++;
      } catch (error) {
        console.error('Failed to migrate task:', oldTask, error);
        // Continue with other tasks
      }
    }

    // Mark migration as complete
    localStorage.setItem(MIGRATION_FLAG_KEY, 'true');

    // Keep old data for a while as backup (don't remove it immediately)
    console.log(`Successfully migrated ${migratedCount} tasks to SQLite database`);

    return { success: true, migratedCount };
  } catch (error: unknown) {
    console.error('Migration failed:', error);
    return {
      success: false,
      migratedCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

/**
 * Remove old localStorage data after successful migration
 * Only call this after confirming the new database is working
 */
export const cleanupOldStorage = () => {
  try {
    const oldData = localStorage.getItem(OLD_STORAGE_KEY);
    if (oldData) {
      // Create a backup key just in case
      localStorage.setItem(`${OLD_STORAGE_KEY}_backup`, oldData);
      // Remove the old key
      localStorage.removeItem(OLD_STORAGE_KEY);
      console.log('Old localStorage data backed up and removed');
    }
  } catch (error) {
    console.error('Failed to cleanup old storage:', error);
  }
};

/**
 * Restore from backup if something went wrong
 */
export const restoreFromBackup = () => {
  try {
    const backup = localStorage.getItem(`${OLD_STORAGE_KEY}_backup`);
    if (backup) {
      localStorage.setItem(OLD_STORAGE_KEY, backup);
      localStorage.removeItem(MIGRATION_FLAG_KEY);
      console.log('Restored from backup');
      return true;
    }
  } catch (error) {
    console.error('Failed to restore from backup:', error);
  }
  return false;
};
