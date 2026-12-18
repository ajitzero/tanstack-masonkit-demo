export interface Library {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** The React adapter's npm package, whose weekly downloads the detail page loads. */
  npm: string;
  accent: string;
  tags: string[];
}

export const LIBRARIES: Library[] = [
  {
    id: 'router',
    name: 'TanStack Router',
    tagline: 'Type-safe routing with built-in data loading.',
    description: 'Fully typed routes, params and search params, with loaders, caching, preloading and nested layouts. This app runs on it: the same route tree drives the browser and a native navigation stack.',
    npm: '@tanstack/react-router',
    accent: '#10b981',
    tags: ['routing', 'loaders', 'search params'],
  },
  {
    id: 'start',
    name: 'TanStack Start',
    tagline: 'The full-stack framework built on Router.',
    description: 'Server rendering, streaming and server functions on top of TanStack Router, deployable anywhere Vite builds to.',
    npm: '@tanstack/react-start',
    accent: '#14b8a6',
    tags: ['ssr', 'server functions', 'full-stack'],
  },
  {
    id: 'query',
    name: 'TanStack Query',
    tagline: 'Async state, fetching and caching.',
    description: 'Declarative server-state management: queries, mutations, background refetching, pagination and cache invalidation.',
    npm: '@tanstack/react-query',
    accent: '#ef4444',
    tags: ['data fetching', 'caching', 'mutations'],
  },
  {
    id: 'table',
    name: 'TanStack Table',
    tagline: 'Headless tables and datagrids.',
    description: 'Sorting, filtering, grouping, pagination and column state as logic only, so the markup stays yours.',
    npm: '@tanstack/react-table',
    accent: '#3b82f6',
    tags: ['headless', 'datagrid', 'sorting'],
  },
  {
    id: 'form',
    name: 'TanStack Form',
    tagline: 'Type-safe, headless form state.',
    description: 'Field-level validation, async validators and fine-grained subscriptions that re-render only what changed.',
    npm: '@tanstack/react-form',
    accent: '#eab308',
    tags: ['forms', 'validation', 'headless'],
  },
  {
    id: 'virtual',
    name: 'TanStack Virtual',
    tagline: 'Virtualize long lists and grids.',
    description: 'Render only what is visible in a scrolling element, at 60 fps, for lists, grids and tables of any size.',
    npm: '@tanstack/react-virtual',
    accent: '#8b5cf6',
    tags: ['virtualization', 'performance', 'headless'],
  },
  {
    id: 'store',
    name: 'TanStack Store',
    tagline: 'A small reactive store.',
    description: 'Framework-agnostic, type-safe state with adapters for each framework. Router keeps its own state in it.',
    npm: '@tanstack/react-store',
    accent: '#a16207',
    tags: ['state', 'reactivity'],
  },
  {
    id: 'db',
    name: 'TanStack DB',
    tagline: 'A reactive client store for synced data.',
    description: 'Live queries over normalized collections with optimistic mutations, backed by your API or a sync engine.',
    npm: '@tanstack/react-db',
    accent: '#f97316',
    tags: ['sync', 'live queries', 'optimistic'],
  },
  {
    id: 'pacer',
    name: 'TanStack Pacer',
    tagline: 'Debounce, throttle and queue.',
    description: 'Rate limiting, debouncing, throttling and queuing utilities for controlling how often code runs.',
    npm: '@tanstack/react-pacer',
    accent: '#84cc16',
    tags: ['timing', 'utilities'],
  },
];

export function getLibrary(id: string): Library | undefined {
  return LIBRARIES.find((library) => library.id === id);
}

export function searchLibraries(query: string): Library[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return LIBRARIES;
  return LIBRARIES.filter((library) => {
    const text = [library.name, library.tagline, library.description, ...library.tags].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export interface Downloads {
  weekly: number;
  start: string;
  end: string;
}

/** Last week's downloads from npm's public API; null when it can't be reached. */
export async function fetchWeeklyDownloads(pkg: string, signal?: AbortSignal): Promise<Downloads | null> {
  try {
    const res = await fetch(`https://api.npmjs.org/downloads/point/last-week/${pkg}`, { signal });
    if (!res.ok) return null;
    const body = (await res.json()) as { downloads: number; start: string; end: string };
    return { weekly: body.downloads, start: body.start, end: body.end };
  } catch {
    return null;
  }
}

/** 34401788 → "34.4M". Intl isn't available on every NativeScript runtime. */
export function compactNumber(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}
