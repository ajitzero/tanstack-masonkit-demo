/** Icons a screen draws with the platform's own painting, rather than with a font glyph. */
export type IconName = 'chevron' | 'chevron-right';

export type IconPainter = (view: unknown, name: IconName, color: string) => void;

let painter: IconPainter | undefined;

/**
 * The phone's icon painter, registered by the native entry (app/native/icons.ts). A browser draws these with CSS
 * and never calls this. The cleanup leaves a newer painter alone: after an edit, the new version registers first.
 */
export function setIconPainter(next: IconPainter) {
  painter = next;
  return () => {
    if (painter === next) painter = undefined;
  };
}

/** True when the platform painted the icon. */
export function paintIcon(view: unknown, name: IconName, color: string): boolean {
  if (!painter || !view) return false;
  painter(view, name, color);
  return true;
}
