import type { Router } from '@tanstack/react-router';
import { routeTree } from './routeTree';

/** What both builds of the router share; each platform's entry adds its own history. */
export const routerOptions = {
  routeTree,
  defaultPreload: 'intent',
  defaultPendingMs: 150,
  // Phones: a Link to a route already on the native stack pops back to it instead of pushing a copy.
  native: { defaultStackBehavior: 'reuse' },
} as const;

declare module '@tanstack/react-router' {
  interface Register {
    router: Router<typeof routeTree>;
  }
}
