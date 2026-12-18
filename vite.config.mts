import { defineConfig, mergeConfig } from 'vite';
import { reactConfig } from '@nativescript/vite/react';

// app/main.ts loads app/web/ only in a browser, and it needs the router's browser build.
const withoutWeb = {
  name: 'without-web',
  load: (id: string) => (/\/app\/web\/main\.tsx/.test(id) ? 'export const mount = undefined;' : undefined),
};

// MasonKit branches on desktop flags that @nativescript/vite leaves undefined on iOS and Android.
const desktopFlags = { __WINDOWS__: 'false', __LINUX__: 'false', __MACOS__: 'false' };

export default defineConfig(({ mode }: { mode: string }) =>
  mergeConfig(reactConfig({ mode }, { typeCheck: 'off' }), { define: desktopFlags, plugins: [withoutWeb] }),
);
