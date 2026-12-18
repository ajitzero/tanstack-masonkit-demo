import { Application, ApplicationSettings, Utils, isAndroid, isIOS } from '@nativescript/core';
import {
  DARK_STYLE_STORAGE_KEY,
  initTheme,
  isDarkStyle,
  isThemeMode,
  setResolvedDark,
  THEME_STORAGE_KEY,
  type ThemeMode,
  type ThemeSettings,
} from '../theme';

/** The phone's half of the theme setting: kept in the app's settings, applied through the platform. */
export function initNativeTheme() {
  const mode = ApplicationSettings.getString(THEME_STORAGE_KEY, 'system');
  const darkStyle = ApplicationSettings.getString(DARK_STYLE_STORAGE_KEY, 'default');
  initTheme(
    { mode: isThemeMode(mode) ? mode : 'system', darkStyle: isDarkStyle(darkStyle) ? darkStyle : 'default' },
    {
      apply: (settings) => {
        applyAppearance(settings.mode);
        setResolvedDark(Application.systemAppearance() === 'dark');
      },
      persist: (settings) => {
        ApplicationSettings.setString(THEME_STORAGE_KEY, settings.mode);
        ApplicationSettings.setString(DARK_STYLE_STORAGE_KEY, settings.darkStyle);
      },
    },
  );
  // The phone's own switch, and the configuration change a chosen mode makes, both arrive here.
  Application.on(Application.systemAppearanceChangedEvent, () => setResolvedDark(Application.systemAppearance() === 'dark'));
}

/**
 * The system and NativeScript both follow the platform's appearance, so the app only has to ask for one: the
 * root view picks up ns-dark (and app.css's dark rules with it) from the configuration change that follows.
 */
function applyAppearance(mode: ThemeMode) {
  if (isAndroid) applyAndroid(mode);
  else if (isIOS) applyIOS(mode);
}

function applyAndroid(mode: ThemeMode) {
  const dark = Application.systemAppearance() === 'dark';
  // Asking for the appearance already in effect would be a configuration change for nothing.
  if (mode === 'dark' ? dark : mode === 'light' ? !dark : false) return;
  if (android.os.Build.VERSION.SDK_INT >= 31) {
    const manager = Utils.android.getApplicationContext().getSystemService(android.content.Context.UI_MODE_SERVICE) as android.app.UiModeManager;
    manager.setApplicationNightMode(
      mode === 'dark' ? android.app.UiModeManager.MODE_NIGHT_YES : mode === 'light' ? android.app.UiModeManager.MODE_NIGHT_NO : android.app.UiModeManager.MODE_NIGHT_AUTO,
    );
    return;
  }
  // Before Android 12 only the app's own (AppCompat) delegate can choose a night mode.
  const delegate = (androidx as unknown as { appcompat?: { app?: { AppCompatDelegate?: any } } })?.appcompat?.app?.AppCompatDelegate;
  if (!delegate) return;
  delegate.setDefaultNightMode(
    mode === 'dark' ? delegate.MODE_NIGHT_YES : mode === 'light' ? delegate.MODE_NIGHT_NO : delegate.MODE_NIGHT_FOLLOW_SYSTEM,
  );
}

function applyIOS(mode: ThemeMode) {
  const window = Utils.ios.getRootViewController()?.view?.window;
  if (!window) return;
  window.overrideUserInterfaceStyle =
    mode === 'dark' ? UIUserInterfaceStyle.Dark : mode === 'light' ? UIUserInterfaceStyle.Light : UIUserInterfaceStyle.Unspecified;
}
