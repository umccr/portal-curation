import { RouteErrorFallbackPage } from '@/features/errors/pages/RouteErrorFallbackPage';
import { curationLimsRoutes, libraryRoutes, limsTablesRoutes } from '@/features/lims/routes';
import type { RouteObject } from 'react-router';

const registeredRoutes: { route: RouteObject; featureName: string }[] = [
  { route: curationLimsRoutes, featureName: 'Curation LIMS' },
  { route: limsTablesRoutes, featureName: 'LIMS tables' },
  { route: libraryRoutes, featureName: 'Library' },
];

const routeRegistry: RouteObject[] = registeredRoutes.map(({ route, featureName }) => ({
  ...route,
  errorElement: <RouteErrorFallbackPage featureName={featureName} />,
}));

export default routeRegistry;
