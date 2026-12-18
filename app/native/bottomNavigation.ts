import { Property, Utils, View } from '@nativescript/core';
import { makeView, registerElement } from 'dominative';
import type { Chrome } from './appearance';

const REGISTERED = Symbol.for('tanstack-native.bottom-navigation');

/** Material's layers, search, tools and info icons, as SVG paths on a 24 by 24 grid. */
const ICONS = {
  layers: 'M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z',
  search:
    'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  tools:
    'M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z',
  info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
};

export interface NavigationItem {
  title: string;
  icon: keyof typeof ICONS;
}

const itemsProperty = new Property<BottomNavigation, NavigationItem[]>({ name: 'items', defaultValue: [] });
const selectedIndexProperty = new Property<BottomNavigation, number>({ name: 'selectedIndex', defaultValue: 0 });
const chromeProperty = new Property<BottomNavigation, Chrome | undefined>({ name: 'chrome', defaultValue: undefined });

/** Android's own bottom navigation bar: Material 3's BottomNavigationView, straight from TypeScript. */
class BottomNavigation extends View {
  declare nativeViewProtected: any;
  declare selectedIndex: number;
  /** Whether a gesture strip update is already queued for the end of this layout pass. */
  private stripQueued = false;

  createNativeView() {
    // NativeScript's app theme is AppCompat's, which has none of Material 3's colors.
    const theme = this._context.getResources().getIdentifier('Theme.Material3.DayNight', 'style', this._context.getPackageName());
    const context = theme ? new android.view.ContextThemeWrapper(this._context, theme) : this._context;
    const bar = new com.google.android.material.bottomnavigation.BottomNavigationView(context);
    bar.setLabelVisibilityMode(1); // LABEL_VISIBILITY_LABELED
    return bar;
  }

  initNativeView() {
    super.initNativeView();
    const owner = new WeakRef(this);
    this.nativeViewProtected.setOnItemSelectedListener(
      new com.google.android.material.navigation.NavigationBarView.OnItemSelectedListener({
        onNavigationItemSelected(item: android.view.MenuItem) {
          owner.deref()?.notify({ eventName: 'select', index: item.getItemId() });
          return true;
        },
      }),
    );
    // Material's own listener would reset the bottom padding to the zero it's handed.
    androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(this.nativeViewProtected, null as never);
    // The view holds this listener, so its proxy lives as long as the bar. The work it defers goes through a
    // timer rather than view.post: a posted java.lang.Runnable is released once it has run, and handing that
    // same proxy to Java again throws "Attempt to use cleared object reference".
    this.nativeViewProtected.addOnLayoutChangeListener(
      new android.view.View.OnLayoutChangeListener({
        onLayoutChange: () => owner.deref()?.queueGestureStrip(),
      }),
    );
  }

  onLoaded() {
    super.onLoaded();
    this.addGestureStrip();
  }

  /** Runs addGestureStrip once the layout pass is over: padding set inside it would request another pass. */
  private queueGestureStrip() {
    if (this.stripQueued) return;
    this.stripQueued = true;
    // NativeScript's timers run on the UI thread, after the pass that scheduled this.
    setTimeout(() => {
      this.stripQueued = false;
      this.addGestureStrip();
    }, 0);
  }

  /**
   * NativeScript consumes the window's insets at its root, so the bar adds the gesture strip to its own 80dp.
   * Runs again after each layout: rotation changes the strip, and before Android 11 it's unknown until the first one.
   */
  private addGestureStrip() {
    const view = this.nativeViewProtected;
    const window = Utils.android.getCurrentActivity()?.getWindow();
    if (!view || !window) return;
    const bottom =
      android.os.Build.VERSION.SDK_INT >= 30
        ? window.getWindowManager().getCurrentWindowMetrics().getWindowInsets().getInsets(android.view.WindowInsets.Type.navigationBars()).bottom
        : (window.getDecorView().getRootWindowInsets()?.getStableInsetBottom() ?? 0);
    const height = 80 + Utils.layout.toDeviceIndependentPixels(bottom);
    if (this.height === height && view.getPaddingBottom() === bottom) return;
    view.setPadding(0, 0, 0, bottom);
    this.height = height;
  }

  [itemsProperty.setNative](items: NavigationItem[]) {
    const menu = this.nativeViewProtected.getMenu();
    menu.clear();
    items.forEach(({ title, icon }, i) => menu.add(0, i, i, title).setIcon(drawIcon(ICONS[icon])));
    menu.getItem(this.selectedIndex)?.setChecked(true);
  }

  [chromeProperty.setNative](chrome: Chrome | undefined) {
    if (!chrome) return;
    const bar = this.nativeViewProtected;
    bar.setBackgroundColor(android.graphics.Color.parseColor(chrome.bar));
    bar.setItemIconTintList(tint(chrome.barSelected, chrome.barOther));
    bar.setItemTextColor(tint(chrome.text, chrome.barOther));
    bar.setItemActiveIndicatorColor(android.content.res.ColorStateList.valueOf(android.graphics.Color.parseColor(chrome.barIndicator)));
  }

  [selectedIndexProperty.setNative](index: number) {
    // Checking the item, unlike setSelectedItemId, doesn't report a selection back.
    const menu = this.nativeViewProtected.getMenu();
    if (index < menu.size()) menu.getItem(index).setChecked(true);
  }
}
itemsProperty.register(BottomNavigation);
selectedIndexProperty.register(BottomNavigation);
chromeProperty.register(BottomNavigation);

function tint(selected: string, other: string) {
  const states = Array.create('[I', 2);
  states[0] = Array.create('int', 1);
  states[0][0] = android.R.attr.state_checked;
  states[1] = Array.create('int', 0);
  const colors = Array.create('int', 2);
  colors[0] = android.graphics.Color.parseColor(selected);
  colors[1] = android.graphics.Color.parseColor(other);
  return new android.content.res.ColorStateList(states, colors);
}

function drawIcon(path: string) {
  const size = Math.round(Utils.layout.toDevicePixels(24));
  const bitmap = android.graphics.Bitmap.createBitmap(size, size, android.graphics.Bitmap.Config.ARGB_8888);
  const canvas = new android.graphics.Canvas(bitmap);
  canvas.scale(size / 24, size / 24);
  canvas.drawPath(androidx.core.graphics.PathParser.createPathFromPathData(path), new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG));
  return new android.graphics.drawable.BitmapDrawable(Utils.android.getApplicationContext().getResources(), bitmap);
}

/** Makes <bottomnavigation> available to React; dominative's registry outlives each version of the app. */
export function registerBottomNavigation() {
  const g = globalThis as { [REGISTERED]?: true };
  if (g[REGISTERED]) return;
  g[REGISTERED] = true;
  registerElement('bottomnavigation', makeView(BottomNavigation as never, {}));
}
