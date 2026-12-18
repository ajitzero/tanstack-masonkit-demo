import { createRoute } from '@tanstack/react-router';
import { AppLink } from '../components/AppLink';
import { Hero } from '../components/Hero';
import { LibraryCard } from '../components/LibraryCard';
import { LIBRARIES } from '../data/libraries';
import { describeDevice, isNative, platformName } from '../platform';
import { Route as rootRoute } from './__root';
import { Screen } from '../components/Screen';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  loader: () => ({ libraries: LIBRARIES, device: describeDevice() }),
  native: { title: 'TanStack', headerLargeTitle: true },
  component: Home,
});

function Home() {
  const { libraries, device } = Route.useLoaderData();
  return (
    <Screen>
      <section className="hero">
        <Hero eyebrow="TanStack Router · NativeScript" title="One route tree. Every platform." />
        <p className="hero-body">
          {isNative
            ? `These routes, loaders and screens are the same code in a browser and on ${platformName}, with a native tab bar and a native page stack in every tab.`
            : 'These routes, loaders and screens are the same code on iOS and Android, where every route is a native page on a native navigation stack.'}
        </p>
        <div className="chips">
          <span className="chip chip-strong">{platformName}</span>
          <span className="chip">{device}</span>
        </div>
      </section>

      {/* Phones have Search and About in the tab bar (native/tabs.tsx). */}
      {!isNative && (
        <AppLink to="/search" search={{ q: '' }} className="search-entry">
          <span className="search-entry-text">Search libraries</span>
        </AppLink>
      )}

      <h2 className="section-title">Libraries</h2>
      <div className="grid">
        {libraries.map((library) => (
          <LibraryCard key={library.id} library={library} />
        ))}
      </div>

      {!isNative && (
        <AppLink to="/about" className="footer-link">
          <span className="footer-link-text">How this app runs</span>
        </AppLink>
      )}
    </Screen>
  );
}
