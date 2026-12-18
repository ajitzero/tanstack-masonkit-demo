import { createRoute } from '@tanstack/react-router';
import { Screen } from '../components/Screen';
import { ToolForm } from '../components/ToolForm';
import { useTools, useToolsReady } from '../data/tools';
import { Route as rootRoute } from './__root';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tools/$toolId',
  // The same form as a new tool, opened over the tabs and filled in with the tool that was tapped.
  native: { title: 'Edit tool' },
  component: EditTool,
});

function EditTool() {
  const { toolId } = Route.useParams();
  const tools = useTools();
  const ready = useToolsReady();
  const tool = tools.find((item) => item.id === toolId);
  // Opened from a link before the list was read: wait rather than claim the tool is gone.
  if (!tool && !ready) {
    return (
      <Screen>
        <p className="muted">Loading…</p>
      </Screen>
    );
  }
  if (!tool) {
    return (
      <Screen>
        <section className="empty">
          <h1 className="empty-title">That tool is gone</h1>
          <p className="muted">It was deleted, or it was never on this device.</p>
        </section>
      </Screen>
    );
  }
  return <ToolForm tool={tool} />;
}
