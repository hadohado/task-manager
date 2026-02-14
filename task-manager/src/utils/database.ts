import initSqlJs from 'sql.js';
import type { Database, SqlJsStatic } from 'sql.js';
import type { Task } from '../types/task';
import * as indexedDB from './indexedDB';

const DB_STORAGE_KEY = 'taskManager_sqlite_db';
const DB_VERSION_KEY = 'taskManager_db_version';
const CURRENT_DB_VERSION = 1;

let dbInstance: Database | null = null;
let SQL: SqlJsStatic | null = null;
let storageType: 'indexeddb' | 'localstorage' | 'memory' = 'memory';
let isStorageAvailable = true;

// Initialize SQL.js
export const initDatabase = async (): Promise<Database> => {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    // Initialize SQL.js
    if (!SQL) {
      SQL = await initSqlJs({
        locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
      });
    }

    // Try to load existing database - IndexedDB first, then localStorage
    let savedDb: Uint8Array | null = null;

    // Try IndexedDB first (larger capacity)
    if (indexedDB.isIndexedDBAvailable()) {
      try {
        savedDb = await indexedDB.loadFromIndexedDB();
        if (savedDb) {
          storageType = 'indexeddb';
          console.log('Loaded database from IndexedDB');
        }
      } catch (error) {
        console.warn('Failed to load from IndexedDB, trying localStorage:', error);
      }
    }

    // Fallback to localStorage
    if (!savedDb) {
      savedDb = loadDatabaseFromLocalStorage();
      if (savedDb) {
        storageType = 'localstorage';
        console.log('Loaded database from localStorage');

        // Migrate to IndexedDB for better storage
        if (indexedDB.isIndexedDBAvailable()) {
          try {
            await indexedDB.saveToIndexedDB(savedDb);
            storageType = 'indexeddb';
            console.log('Migrated database to IndexedDB');
          } catch (error) {
            console.warn('Failed to migrate to IndexedDB:', error);
          }
        }
      }
    }

    if (savedDb) {
      dbInstance = new SQL.Database(savedDb);

      // Check if schema needs migration
      const version = getStoredVersion();
      if (version !== CURRENT_DB_VERSION) {
        await migrateDatabase(dbInstance, version);
      }
    } else {
      // Create new database
      dbInstance = new SQL.Database();
      createSchema(dbInstance);
      saveVersion(CURRENT_DB_VERSION);

      // Determine initial storage type
      if (indexedDB.isIndexedDBAvailable()) {
        storageType = 'indexeddb';
      } else if (isLocalStorageAvailable()) {
        storageType = 'localstorage';
      } else {
        storageType = 'memory';
        isStorageAvailable = false;
      }
    }

    return dbInstance;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    // Fallback to in-memory database
    if (!SQL) {
      SQL = await initSqlJs({
        locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
      });
    }
    dbInstance = new SQL.Database();
    createSchema(dbInstance);
    storageType = 'memory';
    isStorageAvailable = false;
    return dbInstance;
  }
};

// Create database schema
const createSchema = (db: Database) => {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      completedAt TEXT,
      priority TEXT,
      dueDate TEXT
    )
  `);
};

// Migrate database schema (for future versions)
const migrateDatabase = async (db: Database, fromVersion: number) => {
  // Add migration logic here when schema changes
  if (fromVersion < 1) {
    createSchema(db);
  }
  saveVersion(CURRENT_DB_VERSION);
};

// Check if localStorage is available
const isLocalStorageAvailable = (): boolean => {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

// Load database from localStorage
const loadDatabaseFromLocalStorage = (): Uint8Array | null => {
  try {
    const savedDb = localStorage.getItem(DB_STORAGE_KEY);
    if (savedDb) {
      // Convert base64 string back to Uint8Array
      const binaryString = atob(savedDb);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes;
    }
  } catch (error) {
    console.error('Failed to load database from localStorage:', error);
  }
  return null;
};

// Save database to storage (IndexedDB or localStorage)
export const saveDatabaseToStorage = async () => {
  if (!dbInstance || !isStorageAvailable) {
    return;
  }

  try {
    // Export database to Uint8Array
    const data = dbInstance.export();

    // Try IndexedDB first (better capacity)
    if (storageType === 'indexeddb' || indexedDB.isIndexedDBAvailable()) {
      try {
        await indexedDB.saveToIndexedDB(data);
        storageType = 'indexeddb';
        isStorageAvailable = true;
        return;
      } catch (error) {
        console.warn('Failed to save to IndexedDB, trying localStorage:', error);
        storageType = 'localstorage';
      }
    }

    // Fallback to localStorage
    if (storageType === 'localstorage' || isLocalStorageAvailable()) {
      try {
        // Convert Uint8Array to base64 string
        const binaryString = Array.from(data)
          .map((byte: number) => String.fromCharCode(byte))
          .join('');
        const base64 = btoa(binaryString);

        // Try to save to localStorage
        localStorage.setItem(DB_STORAGE_KEY, base64);
        storageType = 'localstorage';
        isStorageAvailable = true;
        return;
      } catch (error: unknown) {
        // Handle storage quota exceeded
        if (
          error instanceof Error &&
          (error.name === 'QuotaExceededError' ||
          (error as { code?: number }).code === 22 ||
          (error as { code?: number }).code === 1014)
        ) {
          console.warn('localStorage quota exceeded. Trying to migrate to IndexedDB...');

          // Try IndexedDB as a last resort
          if (indexedDB.isIndexedDBAvailable()) {
            try {
              await indexedDB.saveToIndexedDB(data);
              storageType = 'indexeddb';
              isStorageAvailable = true;
              console.log('Successfully migrated to IndexedDB');
              return;
            } catch (idbError) {
              console.error('Failed to save to IndexedDB:', idbError);
            }
          }

          console.error('All storage methods failed. Running in memory-only mode.');
          storageType = 'memory';
          isStorageAvailable = false;
        } else {
          console.error('Failed to save database:', error);
          storageType = 'memory';
          isStorageAvailable = false;
        }
      }
    }
  } catch (error) {
    console.error('Failed to export database:', error);
    storageType = 'memory';
    isStorageAvailable = false;
  }
};

// Get stored database version
const getStoredVersion = (): number => {
  try {
    const version = localStorage.getItem(DB_VERSION_KEY);
    return version ? parseInt(version, 10) : 0;
  } catch {
    return 0;
  }
};

// Save database version
const saveVersion = (version: number) => {
  try {
    localStorage.setItem(DB_VERSION_KEY, version.toString());
  } catch {
    // Ignore if can't save version
  }
};

// Check if storage is available
export const isStorageEnabled = (): boolean => {
  return isStorageAvailable;
};

// Get current storage type
export const getStorageType = (): 'indexeddb' | 'localstorage' | 'memory' => {
  return storageType;
};

// Get storage information
export const getStorageInfo = async (): Promise<{
  type: 'indexeddb' | 'localstorage' | 'memory';
  enabled: boolean;
  size?: number;
  quota?: { usage: number; quota: number; percent: number };
}> => {
  const info: {
    type: 'indexeddb' | 'localstorage' | 'memory';
    enabled: boolean;
    size?: number;
    quota?: { usage: number; quota: number; percent: number };
  } = {
    type: storageType,
    enabled: isStorageAvailable,
  };

  try {
    if (storageType === 'indexeddb') {
      info.size = await indexedDB.getDatabaseSize();
      info.quota = await indexedDB.checkStorageQuota();
    } else if (storageType === 'localstorage') {
      const data = localStorage.getItem(DB_STORAGE_KEY);
      if (data) {
        info.size = data.length;
      }
    }
  } catch (error) {
    console.error('Failed to get storage info:', error);
  }

  return info;
};

// Task operations
export const getAllTasks = async (): Promise<Task[]> => {
  const db = await initDatabase();

  try {
    const result = db.exec('SELECT * FROM tasks ORDER BY createdAt DESC');

    if (result.length === 0) {
      return [];
    }

    const columns = result[0].columns;
    const values = result[0].values;

    return values.map((row: (string | number | Uint8Array | null)[]) => {
      const task: Record<string, string | number | Uint8Array | null> = {};
      columns.forEach((col: string, idx: number) => {
        task[col] = row[idx];
      });

      return {
        id: task.id,
        title: task.title,
        description: task.description || undefined,
        completed: task.completed === 1,
        createdAt: new Date(task.createdAt),
        completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
        priority: task.priority || undefined,
        dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
      } as Task;
    });
  } catch (error) {
    console.error('Failed to get tasks:', error);
    return [];
  }
};

export const addTask = async (task: Task): Promise<void> => {
  const db = await initDatabase();

  try {
    db.run(
      `INSERT INTO tasks (id, title, description, completed, createdAt, completedAt, priority, dueDate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.id,
        task.title,
        task.description || null,
        task.completed ? 1 : 0,
        task.createdAt.toISOString(),
        task.completedAt ? task.completedAt.toISOString() : null,
        task.priority || null,
        task.dueDate ? task.dueDate.toISOString() : null,
      ]
    );

    await saveDatabaseToStorage();
  } catch (error) {
    console.error('Failed to add task:', error);
    throw error;
  }
};

export const updateTask = async (id: string, updates: Partial<Task>): Promise<void> => {
  const db = await initDatabase();

  try {
    const setClauses: string[] = [];
    const values: (string | number | null)[] = [];

    if (updates.title !== undefined) {
      setClauses.push('title = ?');
      values.push(updates.title);
    }
    if (updates.description !== undefined) {
      setClauses.push('description = ?');
      values.push(updates.description || null);
    }
    if (updates.completed !== undefined) {
      setClauses.push('completed = ?');
      values.push(updates.completed ? 1 : 0);
    }
    if (updates.completedAt !== undefined) {
      setClauses.push('completedAt = ?');
      values.push(updates.completedAt ? updates.completedAt.toISOString() : null);
    }
    if (updates.priority !== undefined) {
      setClauses.push('priority = ?');
      values.push(updates.priority || null);
    }
    if (updates.dueDate !== undefined) {
      setClauses.push('dueDate = ?');
      values.push(updates.dueDate ? updates.dueDate.toISOString() : null);
    }

    if (setClauses.length > 0) {
      values.push(id);
      db.run(`UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ?`, values);
      await saveDatabaseToStorage();
    }
  } catch (error) {
    console.error('Failed to update task:', error);
    throw error;
  }
};

export const deleteTask = async (id: string): Promise<void> => {
  const db = await initDatabase();

  try {
    db.run('DELETE FROM tasks WHERE id = ?', [id]);
    await saveDatabaseToStorage();
  } catch (error) {
    console.error('Failed to delete task:', error);
    throw error;
  }
};

export const deleteCompletedTasks = async (): Promise<void> => {
  const db = await initDatabase();

  try {
    db.run('DELETE FROM tasks WHERE completed = 1');
    await saveDatabaseToStorage();
  } catch (error) {
    console.error('Failed to delete completed tasks:', error);
    throw error;
  }
};

// Export database for backup
export const exportDatabase = async (): Promise<Uint8Array | null> => {
  if (!dbInstance) {
    await initDatabase();
  }

  try {
    return dbInstance?.export() || null;
  } catch (error) {
    console.error('Failed to export database:', error);
    return null;
  }
};

// Clear all data (useful for testing)
export const clearDatabase = async (): Promise<void> => {
  try {
    localStorage.removeItem(DB_STORAGE_KEY);
    localStorage.removeItem(DB_VERSION_KEY);

    if (dbInstance) {
      dbInstance.close();
      dbInstance = null;
    }
  } catch (error) {
    console.error('Failed to clear database:', error);
  }
};
