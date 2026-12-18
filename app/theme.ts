import { useSyncExternalStore } from 'react';

/** How the app picks its colors: the phone's own setting, or one the user chooses in Settings. */
export type ThemeMode = 'system' | 'light' | 'dark';

/** The dark theme as it comes, or with its backgrounds taken all the way to black for AMOLED screens. */
export type DarkStyle = 'default' | 'black';

export interface ThemeSettings {
  mode: ThemeMode;
  darkStyle: DarkStyle;
}

export const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];
export const DARK_STYLES: DarkStyle[] = ['default', 'black'];

export const THEME_LABELS: Record<ThemeMode, string> = { system: 'System', light: 'Light', dark: 'Dark' };
export const DARK_STYLE_LABELS: Record<DarkStyle, string> = { default: 'Default', black: 'True black' };

/** Where the choices are kept: app settings on a phone, localStorage in a browser. */
export const THEME_STORAGE_KEY = 'theme-mode';
export const DARK_STYLE_STORAGE_KEY = 'dark-style';

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function isDarkStyle(value: unknown): value is DarkStyle {
  return value === 'default' || value === 'black';
}

let settings: ThemeSettings = { mode: 'system', darkStyle: 'default' };
let dark = false;
let apply: (settings: ThemeSettings) => void = () => {};
let persist: (settings: ThemeSettings) => void = () => {};
const listeners = new Set<() => void>();

/**
 * Each entry point calls this once with the settings it saved and its own way of applying and storing them
 * (app/native/theme.ts on a phone, app/web/main.tsx in a browser), so the screens don't care where they run.
 */
export function initTheme(initial: ThemeSettings, hooks: { apply: (settings: ThemeSettings) => void; persist: (settings: ThemeSettings) => void }) {
  settings = initial;
  apply = hooks.apply;
  persist = hooks.persist;
  apply(settings);
}

export function getThemeSettings(): ThemeSettings {
  return settings;
}

export function setThemeMode(mode: ThemeMode) {
  if (mode !== settings.mode) commit({ ...settings, mode });
}

export function setDarkStyle(darkStyle: DarkStyle) {
  if (darkStyle !== settings.darkStyle) commit({ ...settings, darkStyle });
}

function commit(next: ThemeSettings) {
  settings = next;
  persist(settings);
  apply(settings);
  notify();
}

/**
 * Whether the app is showing its dark colors right now: the chosen mode, or the phone's own appearance while
 * the mode is system. The platform's half reports it, since only it can see the phone.
 */
export function setResolvedDark(isDark: boolean) {
  if (isDark === dark) return;
  dark = isDark;
  notify();
}

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The chosen mode, re-rendering the caller when the user picks another one. */
export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, () => settings.mode, () => settings.mode);
}

export function useDarkStyle(): DarkStyle {
  return useSyncExternalStore(subscribe, () => settings.darkStyle, () => settings.darkStyle);
}

export function useResolvedDark(): boolean {
  return useSyncExternalStore(subscribe, () => dark, () => dark);
}
