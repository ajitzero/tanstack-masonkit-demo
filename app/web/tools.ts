import type { Tool, ToolsStore } from '../data/tools';

const DATABASE = 'tanstack-native';
const STORE = 'tools';

/**
 * The browser's tools, in IndexedDB. Preview's page is a sandboxed frame with no origin of its own, where even
 * opening a database throws, so the store falls back to memory and the tools last as long as the page does.
 */
export function createWebToolsStore(): ToolsStore {
  const memory: Tool[] = [];
  let opening: Promise<IDBDatabase> | null = null;

  const open = () =>
    new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('blocked'));
    });

  const database = () => (opening ??= open());

  const run = <T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> =>
    database().then(
      (db) =>
        new Promise<T>((resolve, reject) => {
          const transaction = db.transaction(STORE, mode);
          const result = request(transaction.objectStore(STORE));
          result.onsuccess = () => resolve(result.result);
          result.onerror = () => reject(result.error);
        }),
    );

  const newestFirst = (tools: Tool[]) => [...tools].sort((a, b) => b.createdAt - a.createdAt);

  const remember = (tool: Tool) => {
    const index = memory.findIndex((item) => item.id === tool.id);
    if (index >= 0) memory[index] = tool;
    else memory.push(tool);
  };

  const forget = (id: string) => {
    const index = memory.findIndex((item) => item.id === id);
    if (index >= 0) memory.splice(index, 1);
  };

  return {
    async list() {
      try {
        return newestFirst(await run<Tool[]>('readonly', (store) => store.getAll() as IDBRequest<Tool[]>));
      } catch {
        return newestFirst(memory);
      }
    },
    async save(tool) {
      try {
        await run('readwrite', (store) => store.put(tool) as IDBRequest<IDBValidKey>);
      } catch {
        remember(tool);
      }
    },
    async markDeleted(ids, deletedOn) {
      try {
        for (const id of ids) {
          const tool = await run<Tool | undefined>('readonly', (store) => store.get(id) as IDBRequest<Tool | undefined>);
          if (tool) await run('readwrite', (store) => store.put({ ...tool, deletedOn }) as IDBRequest<IDBValidKey>);
        }
      } catch {
        memory.forEach((item, index) => {
          if (ids.includes(item.id)) memory[index] = { ...item, deletedOn };
        });
      }
    },
    async destroy(ids) {
      try {
        for (const id of ids) await run('readwrite', (store) => store.delete(id) as IDBRequest<undefined>);
      } catch {
        ids.forEach(forget);
      }
    },
  };
}
