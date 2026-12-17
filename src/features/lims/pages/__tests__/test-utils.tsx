/* eslint-disable react-refresh/only-export-components -- Test helpers, never hot-reloaded. */
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { AppShellProvider } from '@/context/AppShellProvider';
import { useAppShell } from '@/context/app-shell-context';

/** Renders the current URL so tests can assert navigation and URL state. */
function LocationProbe() {
  const location = useLocation();
  return <output data-testid='location'>{`${location.pathname}${location.search}`}</output>;
}

/** Renders what the page put in the app shell header. */
function HeaderProbe() {
  const { headerConfig } = useAppShell();
  if (!headerConfig) return null;
  const text =
    headerConfig.mode === 'main'
      ? headerConfig.title
      : headerConfig.breadcrumbs.map((crumb) => crumb.label).join(' / ');
  return <output data-testid='header'>{text}</output>;
}

/** Render `element` at `path`, matched by `routePath`, with the providers the pages need. */
export function renderPage(path: string, routePath: string, element: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, throwOnError: true } },
  });

  return render(
    <QueryClientProvider client={client}>
      <AppShellProvider>
        <MemoryRouter initialEntries={[path]}>
          <HeaderProbe />
          <LocationProbe />
          <Routes>
            <Route path={routePath} element={element} />
            <Route path='*' element={<p>Elsewhere</p>} />
          </Routes>
        </MemoryRouter>
      </AppShellProvider>
    </QueryClientProvider>
  );
}
