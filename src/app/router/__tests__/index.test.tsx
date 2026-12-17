import { describe, expect, it, vi } from 'vitest';
import type { RouteObject } from 'react-router';

const { createBrowserRouterMock } = vi.hoisted(() => ({
  createBrowserRouterMock: vi.fn((routes: RouteObject[], options: unknown) => ({
    routes,
    options,
  })),
}));

vi.mock('react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router')>();
  return {
    ...actual,
    createBrowserRouter: createBrowserRouterMock,
  };
});

vi.mock('@/components/auth/ProtectedRoute', () => ({
  ProtectedRoute: () => null,
}));

vi.mock('@/components/layout/Root', () => ({
  Root: () => null,
}));

vi.mock('@/features/auth/routes', () => ({
  default: { path: '/auth', element: null },
}));

describe('app router', () => {
  it('attaches a custom error element to the default protected Overview route', async () => {
    await import('../index');

    const routes = createBrowserRouterMock.mock.calls[0]?.[0];
    const protectedRoute = routes?.find((route) => route.children);
    const rootRoute = protectedRoute?.children?.find((route) => route.path === '/');
    const overviewRoute = rootRoute?.children?.find((route) => route.index);

    expect(overviewRoute?.errorElement).toBeDefined();
  });

  it('takes the router basename from the Vite base path', async () => {
    await import('../index');

    // `/curation/` in the build (vite.config.ts `base`, checked in hosting-contract.test.ts);
    // Vitest itself runs with `/`.
    expect(createBrowserRouterMock.mock.calls[0]?.[1]).toEqual({
      basename: import.meta.env.BASE_URL,
    });
  });

  it('registers the LIMS pages under the protected root', async () => {
    await import('../index');

    const routes = createBrowserRouterMock.mock.calls[0]?.[0];
    const protectedRoute = routes?.find((route) => route.children);
    const rootRoute = protectedRoute?.children?.find((route) => route.path === '/');
    const paths = rootRoute?.children?.map((route) => route.path).filter(Boolean);

    expect(paths).toEqual(['/curation-lims', '/lims', '/libraries/:libraryId']);
  });
});
