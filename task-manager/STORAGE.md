# SQLite Storage Implementation

## Overview

The Task Manager now uses **SQLite** (via sql.js) for data persistence instead of plain localStorage JSON. This provides:

- **Better data integrity** with proper database schema
- **Larger storage capacity** compared to localStorage
- **Graceful degradation** when storage is full or disabled
- **Automatic migration** from old localStorage format
- **Structured queries** for better performance with large datasets

## How It Works

### 1. SQLite in the Browser

The app uses **sql.js**, which is SQLite compiled to WebAssembly. This allows running a full SQL database directly in the browser without any backend server.

### 2. Storage Mechanism

- **Database Binary**: The SQLite database is exported as a binary blob (Uint8Array)
- **Persistence**: The binary is converted to base64 and stored in localStorage
- **In-Memory Mode**: If localStorage is unavailable, the database runs in memory only

### 3. Database Schema

```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  completed INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  completedAt TEXT,
  priority TEXT,
  dueDate TEXT
)
```

## Edge Case Handling

### Storage Full (QuotaExceededError)

When localStorage reaches its limit:

1. **Detect**: Catch `QuotaExceededError` (error code 22 or 1014)
2. **Recovery**: Try to clear old database and retry save
3. **Fallback**: Switch to in-memory mode if recovery fails
4. **User Notice**: Show warning banner about in-memory-only mode

### Storage Disabled

When localStorage is disabled (private browsing, browser settings):

1. **Initialize in-memory**: Create database without persistence
2. **Continue functioning**: All features work normally
3. **User Notice**: Show info banner about lack of persistence
4. **No crashes**: App remains fully functional

### Browser Compatibility

- **Modern browsers**: Full SQLite support via WebAssembly
- **Older browsers**: Falls back to in-memory mode
- **No localStorage**: Still works, just doesn't persist

## Migration from Old Format

The app automatically migrates tasks from the old localStorage JSON format:

### Migration Process

1. **Check migration flag**: `taskManager_migrated` in localStorage
2. **Load old tasks**: Read from `taskManager_tasks` key
3. **Convert format**: Transform JSON objects to Task interface
4. **Insert to SQLite**: Add each task to database
5. **Mark complete**: Set migration flag to prevent re-running
6. **Backup old data**: Keep old data as `taskManager_tasks_backup`
7. **Clean up**: Remove old key after 2-second delay

### Manual Restoration

If something goes wrong, you can restore from backup:

```javascript
// In browser console
import { restoreFromBackup } from './utils/migrate';
restoreFromBackup();
```

## Storage Status Indicator

The app shows a banner at the top when storage issues occur:

### Warning (Yellow)
```
ℹ️ Storage Disabled: Tasks are being saved in memory only.
They will be lost when you close the browser.
```

### Error (Red)
```
⚠️ Storage Full: Your browser's storage is full.
Tasks will be saved in memory only and lost when you close the browser.
```

## Database Operations

### Adding Tasks
```typescript
await db.addTask(task);
// Automatically saves to localStorage
```

### Updating Tasks
```typescript
await db.updateTask(id, { title: 'New title' });
// Batch updates with single SQL statement
```

### Deleting Tasks
```typescript
await db.deleteTask(id);
// Or delete all completed:
await db.deleteCompletedTasks();
```

### Loading Tasks
```typescript
const tasks = await db.getAllTasks();
// Returns sorted by createdAt DESC
```

## Error Handling

All database operations include error handling:

1. **Try database operation**: Attempt to modify SQLite database
2. **Update local state**: Always update React state (optimistic UI)
3. **Catch errors**: Log errors but don't crash app
4. **Check storage status**: Update storage status flag

This ensures the app never crashes due to storage issues.

## Performance Considerations

### Pros
- **Efficient queries**: SQL is faster than filtering JavaScript arrays
- **Structured data**: Type-safe schema prevents data corruption
- **Scalability**: Can handle thousands of tasks efficiently

### Cons
- **Initial load**: ~500KB WASM file (loaded from CDN, cached)
- **Serialization**: Database must be exported/imported for persistence
- **localStorage limit**: Still subject to ~5-10MB localStorage limit

## Future Enhancements

Possible improvements for larger datasets:

1. **IndexedDB**: Store database binary in IndexedDB (50MB+ limit)
2. **Service Worker**: Cache WASM file for offline use
3. **Compression**: Compress database binary before storing
4. **Partial sync**: Only load recent tasks on startup
5. **Export/Import**: Allow users to download database file

## Testing Storage Limits

To test the storage full scenario:

```javascript
// Fill localStorage to test quota error
try {
  for (let i = 0; i < 1000000; i++) {
    localStorage.setItem('test_' + i, 'x'.repeat(1000));
  }
} catch (e) {
  console.log('Storage full!', e);
}

// Clean up
for (let key in localStorage) {
  if (key.startsWith('test_')) {
    localStorage.removeItem(key);
  }
}
```

## Browser Console Commands

Useful commands for debugging:

```javascript
// Check storage status
console.log(localStorage.getItem('taskManager_sqlite_db')?.length);

// Export database
const db = await initDatabase();
const data = db.export();
console.log('Database size:', data.length, 'bytes');

// Clear everything and start fresh
await clearDatabase();
location.reload();
```

## Conclusion

The SQLite implementation provides a robust, scalable storage solution that gracefully handles edge cases like storage limits and disabled localStorage, while maintaining full functionality in all scenarios.
