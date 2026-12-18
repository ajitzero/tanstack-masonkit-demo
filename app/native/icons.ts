import { Utils } from '@nativescript/core';
import type { IconName } from '../icons';

/** A Material icon's 24 by 24 path, drawn into a drawable and tinted, for the places Android wants a Drawable. */
export function drawPathIcon(path: string, color: string) {
  const size = Math.round(Utils.layout.toDevicePixels(24));
  const bitmap = android.graphics.Bitmap.createBitmap(size, size, android.graphics.Bitmap.Config.ARGB_8888);
  const canvas = new android.graphics.Canvas(bitmap);
  canvas.scale(size / 24, size / 24);
  const paint = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
  paint.setColor(android.graphics.Color.parseColor(color));
  canvas.drawPath(androidx.core.graphics.PathParser.createPathFromPathData(path), paint);
  return new android.graphics.drawable.BitmapDrawable(Utils.android.getApplicationContext().getResources(), bitmap);
}

/** Material's settings gear. */
export const GEAR_PATH =
  'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z';

/** Material's plus, for adding a tool. */
export const PLUS_PATH = 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z';

/** Material's chevron down and chevron right: the marks that say a field opens something. */
export const CHEVRON_PATH = 'M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z';
export const CHEVRON_RIGHT_PATH = 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z';

const PATHS: Record<IconName, string> = { chevron: CHEVRON_PATH, 'chevron-right': CHEVRON_RIGHT_PATH };

/**
 * Paints one of the app's icons into a view's background: the native half of app/icons.ts. The view handed in
 * is a NativeScript view or, for MasonKit's elements, the native view itself.
 */
export function paintNativeIcon(view: unknown, name: IconName, color: string) {
  const candidate = (view as { nativeViewProtected?: unknown } | undefined)?.nativeViewProtected ?? view;
  if (!(candidate instanceof android.view.View)) return;
  candidate.setBackground(drawPathIcon(PATHS[name], color));
}
