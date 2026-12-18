import { ApplicationSettings, Utils, isAndroid } from '@nativescript/core';
import type { Tool, ToolsStore } from '../data/tools';

const DATABASE = 'tools.db';
const SETTINGS_KEY = 'tools';

/**
 * The phone's tools. Android keeps them in a real SQLite database, written through the platform's own
 * SQLiteDatabase, so they survive restarts. iOS has no SQLite without a plugin the Preview shell doesn't ship,
 * so it keeps the same records in the app's settings instead.
 */
export function createNativeToolsStore(): ToolsStore {
  return isAndroid ? sqliteStore() : settingsStore();
}

function sqliteStore(): ToolsStore {
  let database: android.database.sqlite.SQLiteDatabase | null = null;

  const db = () => {
    if (!database) {
      database = Utils.android.getApplicationContext().openOrCreateDatabase(DATABASE, android.content.Context.MODE_PRIVATE, null);
      database.execSQL(
        'CREATE TABLE IF NOT EXISTS tools (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, created_at INTEGER NOT NULL, deleted_on INTEGER)',
      );
      // A file written before the trash existed has no deleted_on column yet.
      if (!hasColumn(database, 'deleted_on')) database.execSQL('ALTER TABLE tools ADD COLUMN deleted_on INTEGER');
    }
    return database;
  };

  // A JS null can't be put into a java.lang.Object[] of bind arguments, so rows are written through
  // ContentValues, which has a proper putNull for the empty deleted_on.
  const deletedValue = (deletedOn: number | null) => {
    const values = new android.content.ContentValues();
    if (deletedOn === null) values.putNull('deleted_on');
    else values.put('deleted_on', new java.lang.Long(deletedOn));
    return values;
  };

  return {
    async list() {
      const cursor = db().rawQuery('SELECT id, name, description, created_at, deleted_on FROM tools', null);
      const tools: Tool[] = [];
      try {
        while (cursor.moveToNext()) {
          tools.push({
            id: cursor.getString(0),
            name: cursor.getString(1),
            description: cursor.getString(2) ?? '',
            createdAt: cursor.getLong(3),
            deletedOn: cursor.isNull(4) ? null : cursor.getLong(4),
          });
        }
      } finally {
        cursor.close();
      }
      return tools;
    },
    async save(tool) {
      const values = deletedValue(tool.deletedOn);
      values.put('id', tool.id);
      values.put('name', tool.name);
      values.put('description', tool.description);
      values.put('created_at', new java.lang.Long(tool.createdAt));
      db().insertWithOnConflict('tools', null, values, android.database.sqlite.SQLiteDatabase.CONFLICT_REPLACE);
    },
    async markDeleted(ids, deletedOn) {
      const values = deletedValue(deletedOn);
      const where = Array.create('java.lang.String', 1);
      for (const id of ids) {
        where[0] = id;
        db().update('tools', values, 'id = ?', where);
      }
    },
    async destroy(ids) {
      const where = Array.create('java.lang.String', 1);
      for (const id of ids) {
        where[0] = id;
        db().delete('tools', 'id = ?', where);
      }
    },
  };
}

function hasColumn(database: android.database.sqlite.SQLiteDatabase, column: string): boolean {
  const cursor = database.rawQuery('PRAGMA table_info(tools)', null);
  try {
    const nameIndex = cursor.getColumnIndex('name');
    while (cursor.moveToNext()) {
      if (cursor.getString(nameIndex) === column) return true;
    }
    return false;
  } finally {
    cursor.close();
  }
}

function settingsStore(): ToolsStore {
  const read = (): Tool[] => {
    try {
      const parsed = JSON.parse(ApplicationSettings.getString(SETTINGS_KEY, '[]'));
      return Array.isArray(parsed) ? (parsed as Tool[]) : [];
    } catch {
      return [];
    }
  };
  const write = (tools: Tool[]) => ApplicationSettings.setString(SETTINGS_KEY, JSON.stringify(tools));
  return {
    async list() {
      return read();
    },
    async save(tool) {
      const tools = read();
      const index = tools.findIndex((item) => item.id === tool.id);
      write(index >= 0 ? tools.map((item) => (item.id === tool.id ? tool : item)) : [tool, ...tools]);
    },
    async markDeleted(ids, deletedOn) {
      write(read().map((item) => (ids.includes(item.id) ? { ...item, deletedOn } : item)));
    },
    async destroy(ids) {
      write(read().filter((item) => !ids.includes(item.id)));
    },
  };
}
