import { createRoute, useNavigate } from '@tanstack/react-router';
import { Fragment, useState } from 'react';
import { Chevron } from '../components/Chevron';
import { useConfirm } from '../components/Confirm';
import { SwipeRow } from '../components/SwipeRow';
import { trashTools, useTools, useTrashedTools } from '../data/tools';
import { isNative } from '../platform';
import { useDarkStyle, useResolvedDark } from '../theme';
import { Route as rootRoute } from './__root';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tools',
  native: { title: 'Tools', headerLargeTitle: true },
  component: ToolsScreen,
});

/**
 * The tools the user made, as a standard list: a row opens the tool, its chevron (or a swipe) reveals Select and
 * Delete, and a long press or two-finger touch starts a selection. The trash field sits above while it holds
 * something.
 */
function ToolsScreen() {
  const tools = useTools();
  const trashed = useTrashedTools();
  const navigate = useNavigate();
  const { confirm, overlay } = useConfirm();
  const [selection, setSelection] = useState<string[] | null>(null);
  const dark = useResolvedDark();
  const black = useDarkStyle() === 'black';
  const paint = dark && black ? '#000000' : undefined;
  const selecting = selection !== null;

  // A tap in selection mode ticks a row; unticking the last one leaves selection mode.
  const toggle = (id: string) =>
    setSelection((ids) => {
      const current = ids ?? [];
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      return next.length ? next : null;
    });
  const startSelection = (id: string) => setSelection((ids) => (ids?.includes(id) ? ids : [...(ids ?? []), id]));

  const remove = (ids: string[]) => {
    const names = tools.filter((tool) => ids.includes(tool.id)).map((tool) => tool.name);
    confirm({
      title: ids.length === 1 ? 'Delete tool?' : `Delete ${ids.length} tools?`,
      message:
        ids.length === 1 ? `“${names[0]}” moves to the trash, where you can restore it.` : 'They move to the trash, where you can restore them.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        void trashTools(ids).then(() => setSelection(null));
      },
    });
  };

  const trashField =
    trashed.length > 0 ? (
      <div className="panel">
        <div className="field" onClick={() => navigate({ to: '/tools/trash' })}>
          <span className="field-label">Trash</span>
          <div className="field-value">
            <span className="field-text">{trashed.length}</span>
            <Chevron direction="right" />
          </div>
        </div>
      </div>
    ) : null;

  if (!tools.length) {
    // Nothing to scroll yet, so the empty state sits in the middle of the page rather than at its top.
    const empty = (
      <div className="empty-fill">
        <div className="empty-state">
          <p className="empty-title">No tools yet</p>
          <p className="muted">Tools you create are kept on this device, ready when you need them.</p>
          <div className="button" onClick={() => navigate({ to: '/tools/new' })}>
            <span className="button-text">Create your first tool</span>
          </div>
        </div>
      </div>
    );
    return (
      <>
        {overlay}
        {isNative ? (
          <div className="empty-page" backgroundColor={paint}>
            {trashField}
            {empty}
          </div>
        ) : (
          <div className="empty-page" style={paint ? { backgroundColor: paint } : undefined}>
            {trashField}
            {empty}
          </div>
        )}
      </>
    );
  }

  const body = (
    <div className="screen-body">
      {trashField}
      <div className="panel">
        {tools.map((tool, index) => (
          <Fragment key={tool.id}>
            {index > 0 && <div className="divider" />}
            <SwipeRow
              selecting={selecting}
              selected={selection?.includes(tool.id) ?? false}
              onPress={() => (selecting ? toggle(tool.id) : navigate({ to: '/tools/$toolId', params: { toolId: tool.id } }))}
              onLongPress={() => startSelection(tool.id)}
              onTwoFinger={() => startSelection(tool.id)}
              trailing={[
                { label: 'Select', onPress: () => startSelection(tool.id) },
                { label: 'Delete', danger: true, onPress: () => remove([tool.id]) },
              ]}
            >
              <span className="row-title">{tool.name}</span>
              {!!tool.description && <span className="row-detail">{tool.description}</span>}
            </SwipeRow>
          </Fragment>
        ))}
      </div>
      {/* A phone adds tools from the header's action; the browser has no native header. */}
      {!isNative && (
        <div className="form-actions">
          <div className="button" onClick={() => navigate({ to: '/tools/new' })}>
            <span className="button-text">New tool</span>
          </div>
        </div>
      )}
    </div>
  );

  const bar = selecting && selection.length > 0 && (
    <div className="list-bar">
      <div className="button button-quiet" onClick={() => setSelection(null)}>
        <span className="button-text">Cancel</span>
      </div>
      <div className="button button-danger" onClick={() => remove(selection)}>
        <span className="button-text">Delete</span>
      </div>
    </div>
  );

  return (
    <>
      {overlay}
      {isNative ? (
        <div className="list-page" backgroundColor={paint}>
          <scrollview className="list-scroll">{body}</scrollview>
          {bar}
        </div>
      ) : (
        <div className="list-page" style={paint ? { backgroundColor: paint } : undefined}>
          <div className="list-scroll">{body}</div>
          {bar}
        </div>
      )}
    </>
  );
}
