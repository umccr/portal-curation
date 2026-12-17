import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppShellContext, type AppShellContextValue } from '@/context/app-shell-context';
import { Sidebar } from '../Sidebar';

function renderSidebar(pathname: string) {
  const value: AppShellContextValue = {
    headerConfig: null,
    setHeaderConfig: vi.fn(),
    clearHeaderConfig: vi.fn(),
    secondarySidebarConfig: null,
    setSecondarySidebarConfig: vi.fn(),
    clearSecondarySidebarConfig: vi.fn(),
    secondarySidebarCollapsed: false,
    setSecondarySidebarCollapsed: vi.fn(),
    userSidebarCollapsed: false,
    isSidebarCollapsed: false,
    temporarySidebarCollapseRequestCount: 0,
    temporarySidebarCollapseExpandedOverride: false,
    toggleSidebar: vi.fn(),
    setSidebarCollapsed: vi.fn(),
    requestTemporarySidebarCollapse: vi.fn(() => vi.fn()),
  };

  // As deployed: the router's basename is the app's /curation/ base path.
  return renderToStaticMarkup(
    <MemoryRouter basename='/curation' initialEntries={[`/curation${pathname}`]}>
      <AppShellContext.Provider value={value}>
        <Sidebar />
      </AppShellContext.Provider>
    </MemoryRouter>
  );
}

describe('Sidebar', () => {
  it('carries the CCGCM / CURATION branding', () => {
    const html = renderSidebar('/');

    expect(html).toContain('>CCGCM<');
    expect(html).toContain('>Curation<');
  });

  it('links the app pages inside the /curation/ base path', () => {
    const html = renderSidebar('/');

    expect(html).toContain('href="/curation/curation-lims"');
    expect(html).toContain('href="/curation/lims/lims"');
  });

  it('links Portal home to the hub at the portal root with a plain anchor', () => {
    const html = renderSidebar('/');

    expect(html).toMatch(/<a href="\/"[^>]*>.*Portal home<\/span><\/a>/);
  });

  it('marks the current section', () => {
    const html = renderSidebar('/lims/dawson_lims');

    expect(html).toMatch(/aria-current="page"[^>]*>.*LIMS tables/);
    expect(html).not.toMatch(/aria-current="page"[^>]*>.*Curation LIMS/);
  });
});
