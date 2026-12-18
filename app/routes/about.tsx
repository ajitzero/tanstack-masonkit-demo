import { createRoute, useRouterState } from '@tanstack/react-router';
import { describeDevice, isNative, platformName } from '../platform';
import { Route as rootRoute } from './__root';
import { Hero } from '../components/Hero';
import { Screen } from '../components/Screen';

const LAYERS = [
  {
    title: 'One route tree',
    body: 'app/routes/ defines every route once: paths, typed params and search, loaders and the screens. The browser and the phone both run it.',
  },
  {
    title: 'Native tabs and pages on phones',
    body: 'The browser’s top navigation is a native tab bar on iOS and Android. In each tab TanStack Router drives a NativeScript Frame: every route is a real page, with the platform’s push transition, swipe back and hardware back button.',
  },
  {
    title: 'HTML that renders natively',
    body: 'Screens are written with <div>, <h1> and <p>. In a browser that is the DOM; on phones MasonKit lays the same elements out with its Rust flexbox and grid engine as native views.',
  },
  {
    title: 'Served from the edge',
    body: 'NativeScript Edge compiles each file on save and every connected phone and browser reloads it in place, staying on the page you were on.',
  },
];

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  native: { title: 'About', headerLargeTitle: true },
  component: About,
});

function About() {
  const href = useRouterState({ select: (state) => state.location.href });
  return (
    <Screen>
      <section className="hero">
        <Hero eyebrow="How this app runs" title="The same code, native where it can be." />
        <p className="hero-body">One route tree and one set of screens, as native views on a phone and as HTML in a browser.</p>
      </section>

      <div className="panel">
        <div className="row">
          <span className="row-label">Running on</span>
          <span className="row-value">{platformName}</span>
        </div>
        <div className="row">
          <span className="row-label">Device</span>
          <span className="row-value">{describeDevice()}</span>
        </div>
        <div className="row">
          <span className="row-label">Rendering</span>
          <span className="row-value">{isNative ? 'Native views (MasonKit)' : 'DOM (react-dom)'}</span>
        </div>
        <div className="row">
          <span className="row-label">Location</span>
          <span className="row-value stat-mono">{href}</span>
        </div>
      </div>

      {LAYERS.map((layer, i) => (
        <section key={layer.title} className="step">
          <span className="step-number">{i + 1}</span>
          <div className="step-text">
            <h3 className="card-title">{layer.title}</h3>
            <p className="card-body">{layer.body}</p>
          </div>
        </section>
      ))}
    </Screen>
  );
}
