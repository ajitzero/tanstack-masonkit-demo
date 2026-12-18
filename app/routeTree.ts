// Code-based routes, one file per route; each route file exports its Route.
import { Route as rootRoute } from './routes/__root';
import { Route as indexRoute } from './routes/index';
import { Route as libraryRoute } from './routes/library';
import { Route as searchRoute } from './routes/search';
import { Route as toolsRoute } from './routes/tools';
import { Route as newToolRoute } from './routes/tool-new';
import { Route as editToolRoute } from './routes/tool-edit';
import { Route as trashRoute } from './routes/tools-trash';
import { Route as aboutRoute } from './routes/about';
import { Route as settingsRoute } from './routes/settings';

export const routeTree = rootRoute.addChildren([
  indexRoute,
  libraryRoute,
  searchRoute,
  toolsRoute,
  newToolRoute,
  editToolRoute,
  trashRoute,
  aboutRoute,
  settingsRoute,
]);
