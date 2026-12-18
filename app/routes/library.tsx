import { createRoute, notFound } from '@tanstack/react-router';
import { useState } from 'react';
import { AppLink } from '../components/AppLink';
import { LibraryCard } from '../components/LibraryCard';
import { compactNumber, fetchWeeklyDownloads, getLibrary, LIBRARIES } from '../data/libraries';
import { isNative } from '../platform';
import { shareLibrary } from '../share';
import { Route as rootRoute } from './__root';
import { Screen } from '../components/Screen';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/libraries/$libraryId',
  loader: async ({ params, abortController }) => {
    const library = getLibrary(params.libraryId);
    if (!library) throw notFound();
    const downloads = await fetchWeeklyDownloads(library.npm, abortController.signal);
    const others = LIBRARIES.filter((other) => other.id !== library.id);
    const sharesTag = others.filter((other) => other.tags.some((tag) => library.tags.includes(tag)));
    const related = sharesTag.length ? { title: 'Related', libraries: sharesTag } : { title: 'More from TanStack', libraries: others.slice(0, 3) };
    return { library, downloads, related };
  },
  native: ({ params }) => ({ title: getLibrary(params.libraryId)?.name ?? 'Library' }),
  pendingComponent: Loading,
  notFoundComponent: Missing,
  component: LibraryScreen,
});

function LibraryScreen() {
  const { library, downloads, related } = Route.useLoaderData();
  const [shared, setShared] = useState<string | null>(null);

  async function share() {
    const result = await shareLibrary(library);
    setShared(result === 'copied' ? 'Link copied' : null);
  }

  return (
    <Screen>
      <section className="detail-hero">
        <div className="detail-accent" style={{ backgroundColor: library.accent }} />
        <h1 className="detail-title">{library.name}</h1>
        <p className="detail-tagline">{library.tagline}</p>
      </section>

      <div className="stats">
        <div className="stat">
          <span className="stat-value">{downloads ? compactNumber(downloads.weekly) : '—'}</span>
          <span className="stat-label">{downloads ? 'npm downloads last week' : 'npm is unreachable'}</span>
        </div>
        <div className="stat">
          <span className="stat-value stat-mono">{library.npm}</span>
          <span className="stat-label">React package</span>
        </div>
      </div>

      <p className="prose">{library.description}</p>

      <div className="tags">
        {library.tags.map((tag) => (
          <AppLink key={tag} to="/search" search={{ q: tag }} className="tag tag-link">
            {tag}
          </AppLink>
        ))}
      </div>

      {/* Phones have Share in the native header (native/header.tsx). */}
      {!isNative && (
        <div className="actions">
          <div className="button" onClick={share}>
            <span className="button-text">Share</span>
          </div>
          {shared ? <span className="muted">{shared}</span> : null}
        </div>
      )}

      <h2 className="section-title">{related.title}</h2>
      <div className="grid">
        {related.libraries.map((other) => (
          <LibraryCard key={other.id} library={other} />
        ))}
      </div>
    </Screen>
  );
}

function Loading() {
  return (
    <Screen>
      <section className="detail-hero">
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-line" />
      </section>
      <p className="muted">Loading from npm…</p>
    </Screen>
  );
}

function Missing() {
  const { libraryId } = Route.useParams();
  return (
    <Screen>
      <section className="empty">
        <h1 className="empty-title">No library called “{libraryId}”</h1>
        <AppLink to="/search" search={{ q: libraryId }} className="button">
          <span className="button-text">Search instead</span>
        </AppLink>
      </section>
    </Screen>
  );
}
