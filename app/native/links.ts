import type { AnyRouter, LinkOptions } from '@tanstack/react-router';

type LinkHandler = (router: AnyRouter, options: LinkOptions) => boolean;

let handler: LinkHandler | undefined;

/**
 * Each native page is its own React root, so links reach the tab bar here rather than through a context. The
 * returned cleanup leaves a newer handler alone: after an edit, the new version mounts before the old one goes.
 */
export function setLinkHandler(next: LinkHandler) {
  handler = next;
  return () => {
    if (handler === next) handler = undefined;
  };
}

/** True when the link belongs to another tab and was opened there. */
export function openInTab(router: AnyRouter, options: LinkOptions): boolean {
  return handler?.(router, options) ?? false;
}
