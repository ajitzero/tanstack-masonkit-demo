import { Application, ContentView, type View } from '@nativescript/core';
import createRoot from './main';

// Local builds only: on the edge, the shell owns Application.run and imports app/main.ts.
// create() must return a View synchronously and createRoot() is async, so the root fills in when it resolves.
Application.run({
  create: () => {
    const root = new ContentView();
    createRoot().then(
      (view) => (root.content = view as View),
      (error) => console.error(error),
    );
    return root;
  },
});
