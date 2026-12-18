import { render } from '@nativescript-community/react';
import { document } from 'dominative';
import { isAndroid } from '@nativescript/core';
import { setToolsStore } from '../data/tools';
import { setChoiceDialog, setConfirmDialog } from '../dialogs';
import { setIconPainter } from '../icons';
import { registerBottomNavigation } from './bottomNavigation';
import { confirmNative, showChoiceDialog } from './dialog';
import { paintNativeIcon } from './icons';
import { registerMasonElements } from './mason';
import { createTabs, TabsApp, type Tabs } from './tabs';
import { initNativeTheme } from './theme';
import { createNativeToolsStore } from './tools';

const RUNNING = Symbol.for('tanstack-native.tabs');

/**
 * NativeScript Preview calls this on boot and after every edit, and shows the view it returns in place of the
 * last one. The new version opens the tab the last one was on and reopens each tab's native page stack, so an
 * edit re-renders the page you're on without losing your place.
 */
export function createRoot() {
  registerMasonElements();
  if (isAndroid) registerBottomNavigation();
  // Before the first render, so the app opens in the theme the user chose.
  initNativeTheme();
  // Settings' fields ask for the platform's own choice menu, and draw their chevron with the platform's paint.
  setChoiceDialog(showChoiceDialog);
  setIconPainter(paintNativeIcon);
  // Deleting and restoring ask first, in the platform's own dialog.
  setConfirmDialog(confirmNative);
  // The tools the user makes: SQLite on Android, the app's settings on iOS.
  setToolsStore(createNativeToolsStore());
  const g = globalThis as { [RUNNING]?: Tabs };
  const state = (g[RUNNING] = createTabs(g[RUNNING]));

  const root = document.createElement('contentview');
  // The app's DOM ends here. DOM events bubble up through parentNode, and Preview's own views above the root
  // aren't DOM nodes, so a bubbling event (an <input>'s input, for one) would fail on reaching them.
  Object.defineProperty(root, 'parentNode', { get: () => null, set: () => {}, configurable: true });
  render(<TabsApp state={state} />, root);
  return root;
}
