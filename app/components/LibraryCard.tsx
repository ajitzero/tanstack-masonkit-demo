import type { Library } from '../data/libraries';
import { AppLink } from './AppLink';

export function LibraryCard({ library }: { library: Library }) {
  return (
    <AppLink to="/libraries/$libraryId" params={{ libraryId: library.id }} className="card">
      <div className="card-accent" style={{ backgroundColor: library.accent }} />
      <h3 className="card-title">{library.name}</h3>
      <p className="card-body">{library.tagline}</p>
      <div className="tags">
        {library.tags.slice(0, 2).map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
    </AppLink>
  );
}
