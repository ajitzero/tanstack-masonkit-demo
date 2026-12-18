import { createHashHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';
import { setToolsStore } from '../data/tools';
import { routerOptions } from '../router';
import {
  DARK_STYLE_STORAGE_KEY,
  getThemeSettings,
  initTheme,
  isDarkStyle,
  isThemeMode,
  setResolvedDark,
  THEME_STORAGE_KEY,
  type ThemeSettings,
} from '../theme';
import { createWebToolsStore } from './tools';

/**
 * The browser calls this on boot and after every edit. Hash history keeps the location in the page's URL,
 * so an edit, a reload and the back button all land where you were.
 */
export function mount() {
  const container = document.getElementById('app') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'app' }));
  const router = createRouter({ ...routerOptions, history: createHashHistory() });
  // Before the first render, so the page opens in the theme the user chose.
  const stopFollowing = applyTheme();
  setToolsStore(createWebToolsStore());
  const root = createRoot(container);
  root.render(<RouterProvider router={router} />);
  return () => {
    stopFollowing();
    root.unmount();
  };
}

/**
 * The browser's half of the theme setting: ns-dark on <html>, as NativeScript puts it on a phone's root view,
 * so app.css's dark rules serve both. System follows the browser's own preference.
 */
function applyTheme() {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const paint = ({ mode }: ThemeSettings) => {
    const dark = mode === 'dark' || (mode === 'system' && media.matches);
    document.documentElement.classList.toggle('ns-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    setResolvedDark(dark);
  };
  initTheme({ mode: readSavedMode(), darkStyle: readSavedDarkStyle() }, { apply: paint, persist: save });
  // While the mode is system, the browser switching appearance repaints the app.
  const changed = () => paint(getThemeSettings());
  media.addEventListener('change', changed);
  return () => media.removeEventListener('change', changed);
}

/** Preview's page is a sandboxed frame without storage, so the choice is remembered only where a browser allows it. */
function readSavedMode() {
  const value = read(THEME_STORAGE_KEY);
  return isThemeMode(value) ? value : 'system';
}

function readSavedDarkStyle() {
  const value = read(DARK_STYLE_STORAGE_KEY);
  return isDarkStyle(value) ? value : 'default';
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save({ mode, darkStyle }: ThemeSettings) {
  write(THEME_STORAGE_KEY, mode);
  write(DARK_STYLE_STORAGE_KEY, darkStyle);
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // No storage here: the choice lasts as long as the page.
  }
}
