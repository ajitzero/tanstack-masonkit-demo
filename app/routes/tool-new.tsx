import { createRoute } from '@tanstack/react-router';
import { ToolForm } from '../components/ToolForm';
import { Route as rootRoute } from './__root';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tools/new',
  // Pushed over the tabs like Settings, with the way back in the header.
  native: { title: 'New tool' },
  component: () => <ToolForm />,
});
