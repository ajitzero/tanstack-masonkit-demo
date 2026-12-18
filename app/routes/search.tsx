import { createRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { LibraryCard } from '../components/LibraryCard';
import { searchLibraries } from '../data/libraries';
import { inputValue } from '../input';
import { isNative } from '../platform';
import { Route as rootRoute } from './__root';
import { Screen } from '../components/Screen';

const SUGGESTIONS = ['routing', 'headless', 'caching', 'sync'];

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/search',
  // The query lives in the URL, typed and validated, so a search is a link like any other route.
  validateSearch: (search: Record<string, unknown>): { q: string } => ({ q: typeof search.q === 'string' ? search.q : '' }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ deps }) => ({ results: searchLibraries(deps.q) }),
  native: { title: 'Search', headerLargeTitle: true },
  component: SearchScreen,
});

function SearchScreen() {
  const { q } = Route.useSearch();
  const loaded = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });
  const [text, setText] = useState(q);
  const searched = useRef(q);

  // A link can change the query while this page is open; a query typed here is already in the field.
  useEffect(() => {
    if (q !== searched.current) setText((searched.current = q));
  }, [q]);

  function search(next: string) {
    setText((searched.current = next));
    // A phone shows a new native page for a new URL, which would close the keyboard at every letter.
    if (!isNative) navigate({ search: { q: next }, replace: true });
  }

  const query = isNative ? text : q;
  const results = isNative ? searchLibraries(text) : loaded.results;

  return (
    <Screen>
      <input className="search-input" placeholder="Search by name, feature or tag" value={text} onInput={(event) => search(inputValue(event))} />
      <div className="tags">
        {SUGGESTIONS.map((tag) => (
          <span key={tag} className={tag === query ? 'tag tag-link tag-active' : 'tag tag-link'} onClick={() => search(tag === query ? '' : tag)}>
            {tag}
          </span>
        ))}
      </div>
      <p className="muted">{query ? `${results.length} of 9 libraries match “${query}”` : 'All 9 libraries'}</p>
      <div className="grid">
        {results.map((library) => (
          <LibraryCard key={library.id} library={library} />
        ))}
      </div>
    </Screen>
  );
}
