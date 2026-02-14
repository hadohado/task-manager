/**
 * IndexedDB wrapper for storing SQLite database
 * Provides much larger storage capacity than localStorage (50MB+)
 */

const DB_NAME = 'TaskManagerDB';
const STORE_NAME = 'database';
const DB_VERSION = 1;
const DB_KEY = 'sqlite_db';

let dbConnection: IDBDatabase | null = null;

/**
 * Initialize IndexedDB connection
 */
const initIndexedDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (dbConnection) {
      resolve(dbConnection);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      dbConnection = request.result;
      resolve(dbConnection);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
};

/**
 * Check if IndexedDB is available
 */
export const isIndexedDBAvailable = (): boolean => {
  try {
    return typeof indexedDB !== 'undefined';
  } catch {
    return false;
  }
};

/**
 * Save database binary to IndexedDB
 */
export const saveToIndexedDB = async (data: Uint8Array): Promise<void> => {
  if (!isIndexedDBAvailable()) {
    throw new Error('IndexedDB not available');
  }

  try {
    const db = await initIndexedDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(data, DB_KEY);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to save to IndexedDB'));
    });
  } catch (error) {
    console.error('IndexedDB save error:', error);
    throw error;
  }
};

/**
 * Load database binary from IndexedDB
 */
export const loadFromIndexedDB = async (): Promise<Uint8Array | null> => {
  if (!isIndexedDBAvailable()) {
    return null;
  }

  try {
    const db = await initIndexedDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(DB_KEY);

      request.onsuccess = () => {
        const result = request.result;
        if (result && result instanceof Uint8Array) {
          resolve(result);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => reject(new Error('Failed to load from IndexedDB'));
    });
  } catch (error) {
    console.error('IndexedDB load error:', error);
    return null;
  }
};

/**
 * Delete database from IndexedDB
 */
export const deleteFromIndexedDB = async (): Promise<void> => {
  if (!isIndexedDBAvailable()) {
    return;
  }

  try {
    const db = await initIndexedDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(DB_KEY);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to delete from IndexedDB'));
    });
  } catch (error) {
    console.error('IndexedDB delete error:', error);
  }
};

/**
 * Get size of stored database
 */
export const getDatabaseSize = async (): Promise<number> => {
  try {
    const data = await loadFromIndexedDB();
    return data ? data.length : 0;
  } catch {
    return 0;
  }
};

/**
 * Clear all IndexedDB data (for testing)
 */
export const clearIndexedDB = async (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      resolve();
      return;
    }

    if (dbConnection) {
      dbConnection.close();
      dbConnection = null;
    }

    const request = indexedDB.deleteDatabase(DB_NAME);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('Failed to clear IndexedDB'));
  });
};

/**
 * Check storage quota (if available)
 */
export const checkStorageQuota = async (): Promise<{
  usage: number;
  quota: number;
  percent: number;
} | null> => {
  try {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const quota = estimate.quota || 0;
      const percent = quota > 0 ? (usage / quota) * 100 : 0;

      return { usage, quota, percent };
    }
  } catch (error) {
    console.error('Failed to check storage quota:', error);
  }
  return null;
};
