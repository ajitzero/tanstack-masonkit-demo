import { useEffect, useSyncExternalStore } from 'react';

/** A tool the user made: a name, an optional description, and when it was saved. */
export interface Tool {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  /** When the tool was moved to the trash (UTC milliseconds), or null while it's still in the list. */
  deletedOn: number | null;
}

/** Where the tools live: SQLite on a phone (app/native/tools.ts), IndexedDB in a browser (app/web/tools.ts). */
export interface ToolsStore {
  /** Every tool, in the trash or not. */
  list(): Promise<Tool[]>;
  /** Writes a tool, adding it or replacing the one with the same id. */
  save(tool: Tool): Promise<void>;
  /** Moves these tools to the trash, or restores them by clearing the timestamp. */
  markDeleted(ids: string[], deletedOn: number | null): Promise<void>;
  /** Removes these tools for good. */
  destroy(ids: string[]): Promise<void>;
}

/** Until a platform registers its own store, the tools last as long as the app does. */
let memory: Tool[] = [];
const memoryStore: ToolsStore = {
  async list() {
    return [...memory];
  },
  async save(tool) {
    const index = memory.findIndex((item) => item.id === tool.id);
    if (index >= 0) memory[index] = tool;
    else memory.unshift(tool);
  },
  async markDeleted(ids, deletedOn) {
    memory = memory.map((item) => (ids.includes(item.id) ? { ...item, deletedOn } : item));
  },
  async destroy(ids) {
    memory = memory.filter((item) => !ids.includes(item.id));
  },
};

let store: ToolsStore = memoryStore;
let all: Tool[] = [];
let live: Tool[] = [];
let trashed: Tool[] = [];
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** The two lists the screens show, kept as stable arrays so a re-render only happens when they change. */
function split() {
  live = all.filter((tool) => tool.deletedOn == null).sort((a, b) => b.createdAt - a.createdAt);
  trashed = all.filter((tool) => tool.deletedOn != null).sort((a, b) => (b.deletedOn ?? 0) - (a.deletedOn ?? 0));
  notify();
}

/** Each entry point registers the store it can offer before the first render. */
export function setToolsStore(next: ToolsStore) {
  store = next;
  loading = null;
  loaded = false;
  all = [];
  split();
}

/** Reads every tool once per session, and again on the first visit after a reload. */
export function loadTools(): Promise<void> {
  loading ??= store
    .list()
    .then((tools) => {
      all = tools;
      loaded = true;
      split();
    })
    .catch(() => {
      // Keep whatever is on screen; the list is read again on the next visit.
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** Adds a new tool, or writes over the one with the same id. */
export async function saveTool(tool: Tool): Promise<void> {
  await store.save(tool);
  const index = all.findIndex((item) => item.id === tool.id);
  all = index >= 0 ? all.map((item) => (item.id === tool.id ? tool : item)) : [tool, ...all];
  split();
}

/** Moves tools to the trash: they leave the list but stay in the database. */
export async function trashTools(ids: string[]): Promise<void> {
  const deletedOn = Date.now();
  await store.markDeleted(ids, deletedOn);
  all = all.map((item) => (ids.includes(item.id) ? { ...item, deletedOn } : item));
  split();
}

/** Brings tools back out of the trash. */
export async function restoreTools(ids: string[]): Promise<void> {
  await store.markDeleted(ids, null);
  all = all.map((item) => (ids.includes(item.id) ? { ...item, deletedOn: null } : item));
  split();
}

/** Removes tools for good, from the trash. */
export async function destroyTools(ids: string[]): Promise<void> {
  await store.destroy(ids);
  all = all.filter((item) => !ids.includes(item.id));
  split();
}

export function newToolId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function useSnapshot(read: () => Tool[]): Tool[] {
  useEffect(() => {
    void loadTools();
  }, []);
  return useSyncExternalStore(subscribe, read, read);
}

/** The tools in the list, re-rendering when one is added, edited, trashed or restored. */
export function useTools(): Tool[] {
  return useSnapshot(() => live);
}

/** The tools in the trash, newest deletion first. */
export function useTrashedTools(): Tool[] {
  return useSnapshot(() => trashed);
}

/** Whether the list has been read from the store yet, so a page opened directly knows to wait. */
export function useToolsReady(): boolean {
  useEffect(() => {
    void loadTools();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => loaded,
    () => loaded,
  );
}
