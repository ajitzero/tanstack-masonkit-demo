import { createRootRoute, Outlet } from '@tanstack/react-router';
import { AppLink } from '../components/AppLink';
import { isNative, platformName } from '../platform';
import { Screen } from '../components/Screen';
import { useDarkStyle, useResolvedDark } from '../theme';

export const Route = createRootRoute({
  // On phones each route is its own native page under a native header, so the root adds nothing around them.
  component: isNative ? Outlet : WebShell,
  notFoundComponent: NotFound,
});

function WebShell() {
  // True black reaches the browser's own chrome too: the shell and the top bar, set on the elements themselves.
  const dark = useResolvedDark();
  const black = useDarkStyle() === 'black';
  const paint = dark && black ? { backgroundColor: '#000000' } : undefined;
  return (
    <div className="shell" style={paint}>
      <header className="topbar" style={paint}>
        <AppLink to="/" className="brand">
          <span className="brand-mark">TS</span>
          <span className="brand-name">TanStack Native</span>
        </AppLink>
        <nav className="nav">
          <AppLink to="/" className="nav-link" activeClassName="nav-link-active" activeOptions={{ exact: true }}>
            Libraries
          </AppLink>
          <AppLink to="/search" search={{ q: '' }} className="nav-link" activeClassName="nav-link-active" activeOptions={{ includeSearch: false }}>
            Search
          </AppLink>
          <AppLink to="/tools" className="nav-link" activeClassName="nav-link-active">
            Tools
          </AppLink>
          <AppLink to="/about" className="nav-link" activeClassName="nav-link-active">
            About
          </AppLink>
        </nav>
        <span className="chip topbar-chip">{platformName}</span>
        <AppLink to="/settings" className="icon-button" activeClassName="icon-button-active">
          <span className="icon-glyph">⚙</span>
        </AppLink>
      </header>
      <Outlet />
    </div>
  );
}

function NotFound() {
  return (
    <Screen>
      <section className="empty">
        <h1 className="empty-title">Nothing here</h1>
        <p className="muted">That page isn't part of this app.</p>
        <AppLink to="/" className="button">
          <span className="button-text">Back to the libraries</span>
        </AppLink>
      </section>
    </Screen>
  );
}
