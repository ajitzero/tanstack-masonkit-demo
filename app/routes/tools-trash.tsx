import { createRoute } from '@tanstack/react-router';
import { Fragment, useState } from 'react';
import { useConfirm } from '../components/Confirm';
import { SwipeRow } from '../components/SwipeRow';
import { destroyTools, restoreTools, useTrashedTools, type Tool } from '../data/tools';
import { isNative } from '../platform';
import { useDarkStyle, useResolvedDark } from '../theme';
import { Route as rootRoute } from './__root';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tools/trash',
  // A page of its own, like the tool form: the tab bar steps aside and the header carries the way back.
  native: { title: 'Trash' },
  component: Trash,
});

/**
 * The deleted tools, as a standard list: a row's chevron (or a swipe) reveals Restore, Select and Delete, a long
 * press or two-finger touch starts a selection, and the bar at the bottom acts on it.
 */
function Trash() {
  const trashed = useTrashedTools();
  const [selection, setSelection] = useState<string[] | null>(null);
  const { confirm, overlay } = useConfirm();
  const dark = useResolvedDark();
  const black = useDarkStyle() === 'black';
  // True black: the page itself goes to #000, as the screens do.
  const paint = dark && black ? '#000000' : undefined;
  const selecting = selection !== null;

  const toggle = (id: string) =>
    setSelection((ids) => {
      const current = ids ?? [];
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      return next.length ? next : null;
    });
  const startSelection = (id: string) => setSelection((ids) => (ids?.includes(id) ? ids : [...(ids ?? []), id]));

  const restore = (ids: string[]) => {
    confirm({
      title: ids.length === 1 ? 'Restore this tool?' : `Restore ${ids.length} tools?`,
      message: ids.length === 1 ? 'It goes back to the tools list.' : 'They go back to the tools list.',
      confirmLabel: 'Restore',
      onConfirm: () => {
        void restoreTools(ids).then(() => setSelection(null));
      },
    });
  };

  const destroy = (ids: string[]) => {
    confirm({
      title: ids.length === 1 ? 'Delete this tool for good?' : `Delete ${ids.length} tools for good?`,
      message: ids.length === 1 ? 'It is removed from this device. This cannot be undone.' : 'They are removed from this device. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        void destroyTools(ids).then(() => setSelection(null));
      },
    });
  };

  const body = (
    <div className="screen-body">
      <div className="panel">
        {trashed.map((tool, index) => (
          <Fragment key={tool.id}>
            {index > 0 && <div className="divider" />}
            <SwipeRow
              selecting={selecting}
              selected={selection?.includes(tool.id) ?? false}
              onPress={() => toggle(tool.id)}
              onLongPress={() => startSelection(tool.id)}
              onTwoFinger={() => startSelection(tool.id)}
              leading={{ label: 'Restore', onPress: () => restore([tool.id]) }}
              trailing={[
                { label: 'Select', onPress: () => startSelection(tool.id) },
                { label: 'Delete', danger: true, onPress: () => destroy([tool.id]) },
              ]}
            >
              <span className="row-title">{tool.name}</span>
              <span className="row-detail">{detail(tool)}</span>
            </SwipeRow>
          </Fragment>
        ))}
      </div>
    </div>
  );

  // With nothing in it, the message sits in the middle of the page rather than at its top.
  const content = !trashed.length ? (
    <div className="empty-fill">
      <div className="empty-state">
        <p className="empty-title">The trash is empty</p>
        <p className="muted">Tools you delete are kept here until you delete them for good.</p>
      </div>
    </div>
  ) : (
    <>
      {isNative ? <scrollview className="list-scroll">{body}</scrollview> : <div className="list-scroll">{body}</div>}
      {selecting && selection.length > 0 && (
        <div className="list-bar">
          <div className="button button-quiet" onClick={() => setSelection(null)}>
            <span className="button-text">Cancel</span>
          </div>
          <div className="button button-quiet" onClick={() => restore(selection)}>
            <span className="button-text">Restore</span>
          </div>
          <div className="button button-danger" onClick={() => destroy(selection)}>
            <span className="button-text">Delete</span>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {overlay}
      {isNative ? (
        <div className="list-page" backgroundColor={paint}>
          {content}
        </div>
      ) : (
        <div className="list-page" style={paint ? { backgroundColor: paint } : undefined}>
          {content}
        </div>
      )}
    </>
  );
}

/** When it was deleted, and what it was. */
function detail(tool: Tool): string {
  const deleted = tool.deletedOn ? new Date(tool.deletedOn).toLocaleDateString() : '';
  return tool.description ? `${deleted} · ${tool.description}` : deleted;
}
