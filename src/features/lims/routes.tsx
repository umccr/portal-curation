/* eslint-disable react-refresh/only-export-components -- A route config module, not a fast-refresh boundary: it exports route objects and lazy-loads the pages. */
import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router';

const CurationLimsPage = lazy(() =>
  import('./pages/CurationLimsPage').then((m) => ({ default: m.CurationLimsPage }))
);
const LimsTablesPage = lazy(() =>
  import('./pages/LimsTablesPage').then((m) => ({ default: m.LimsTablesPage }))
);
const LibraryDetailPage = lazy(() =>
  import('./pages/LibraryDetailPage').then((m) => ({ default: m.LibraryDetailPage }))
);

/** The Overview page is the app's index route; see `src/app/router/index.ts`. */
export const curationLimsRoutes: RouteObject = {
  path: '/curation-lims',
  element: <CurationLimsPage />,
};

export const limsTablesRoutes: RouteObject = {
  path: '/lims',
  children: [
    { index: true, element: <Navigate to='/lims/lims' replace /> },
    { path: ':tableId', element: <LimsTablesPage /> },
  ],
};

export const libraryRoutes: RouteObject = {
  path: '/libraries/:libraryId',
  element: <LibraryDetailPage />,
};
