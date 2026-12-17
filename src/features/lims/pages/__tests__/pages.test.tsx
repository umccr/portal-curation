// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { generateMockLims } from '../../data/mock/generate';
import { LIMS_TABLES, type LimsRow } from '../../data/tables';
import { setMockLimsData } from '../../api/mock-db';
import { isCurationRow } from '../../data/mock/generate';
import { OverviewPage } from '../OverviewPage';
import { CurationLimsPage } from '../CurationLimsPage';
import { LimsTablesPage } from '../LimsTablesPage';
import { LibraryDetailPage } from '../LibraryDetailPage';
import { renderPage } from './test-utils';

const data = generateMockLims({ now: new Date('2026-12-18T09:30:00Z') });

beforeAll(() => setMockLimsData(data));
afterAll(() => setMockLimsData(null));
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const location = () => screen.getByTestId('location').textContent;
const header = () => screen.getByTestId('header').textContent;

/** Wait for the DataTable toolbar to settle on "N items" (it shows 0 while loading). */
async function expectItemCount(count: number) {
  await waitFor(() => {
    expect(document.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.getByText(/^\d+ items?$/).textContent).toBe(
      `${count} ${count === 1 ? 'item' : 'items'}`
    );
  });
}

describe('OverviewPage', () => {
  it('shows each table with its row count, linking to its page', async () => {
    renderPage('/', '/', <OverviewPage />);

    expect(header()).toBe('Overview');
    for (const table of LIMS_TABLES) {
      const tile = (await screen.findByText(table.label)).closest('a');
      expect(tile, table.id).not.toBeNull();
      await waitFor(() =>
        expect(tile?.textContent).toMatch(
          new RegExp(`${data.tables[table.id].length.toLocaleString()}\\s*rows`)
        )
      );
      expect(tile?.getAttribute('href')).toBe(
        table.id === 'curation_lims' ? '/curation-lims' : `/lims/${table.id}`
      );
    }
  });

  it('shows the libraries loaded in the last 7 and 30 days', async () => {
    renderPage('/', '/', <OverviewPage />);

    const nowMs = new Date(data.now).getTime();
    const loadedSince = (days: number) =>
      new Set(
        Object.values(data.tables)
          .flat()
          .filter((row) => new Date(row.load_datetime ?? 0).getTime() >= nowMs - days * 86_400_000)
          .map((row) => row.library_id)
      ).size;

    const week = (await screen.findByText('Libraries loaded · last 7 days')).closest('div');
    const month = screen.getByText('Libraries loaded · last 30 days').closest('div');
    await waitFor(() => expect(week?.parentElement?.textContent).toContain(String(loadedSince(7))));
    expect(month?.parentElement?.textContent).toContain(String(loadedSince(30)));
  });

  it('lists the most recent loads with links to their libraries', async () => {
    renderPage('/', '/', <OverviewPage />);

    const recent = [...data.tables.lims, ...data.tables.external_lims]
      .sort((a, b) => (b.load_datetime ?? '').localeCompare(a.load_datetime ?? ''))
      .slice(0, 10);
    const link = await screen.findByRole('link', { name: recent[0].library_id ?? '' });
    expect(link.getAttribute('href')).toBe(`/libraries/${recent[0].library_id}`);
    expect(screen.getByText('Recent loads')).toBeTruthy();
  });
});

describe('CurationLimsPage', () => {
  it('pages through curation_lims, ten rows at a time by default', async () => {
    renderPage('/curation-lims', '/curation-lims', <CurationLimsPage />);

    expect(header()).toBe('Curation LIMS');
    await expectItemCount(data.tables.curation_lims.length);
    expect(await screen.findByText(data.tables.curation_lims[0].library_id ?? '')).toBeTruthy();
    // Header row plus ten data rows.
    expect(screen.getAllByRole('row')).toHaveLength(11);
  });

  it('restores search and filters from the URL', async () => {
    const expected = data.tables.curation_lims.filter(
      (row) => row.workflow === 'clinical' && row.type === 'WGS'
    );
    renderPage('/curation-lims?workflow=clinical&type=WGS', '/curation-lims', <CurationLimsPage />);

    await expectItemCount(expected.length);
    expect(screen.getByText('Workflow: clinical')).toBeTruthy();
    expect(screen.getByText('Type: WGS')).toBeTruthy();
  });

  it('filters by sequencing run date range', async () => {
    const expected = data.tables.curation_lims.filter(
      (row) => (row.sequencing_run_date ?? '') >= '2026-11-01'
    );
    renderPage('/curation-lims?runDateFrom=2026-11-01', '/curation-lims', <CurationLimsPage />);

    await expectItemCount(expected.length);
  });

  it('searches library, subject and sample IDs', async () => {
    const target = data.tables.curation_lims.find(
      (row) => row.internal_subject_id !== null
    ) as LimsRow;
    const expected = data.tables.curation_lims.filter(
      (row) => row.internal_subject_id === target.internal_subject_id
    );
    renderPage(
      `/curation-lims?search=${target.internal_subject_id}`,
      '/curation-lims',
      <CurationLimsPage />
    );

    await expectItemCount(expected.length);
    expect(screen.getByText(`Search: ${target.internal_subject_id}`)).toBeTruthy();
  });

  it('sorts by a column through the URL', async () => {
    renderPage('/curation-lims', '/curation-lims', <CurationLimsPage />);
    await expectItemCount(data.tables.curation_lims.length);

    await userEvent.click(screen.getByRole('button', { name: /^Library ID/ }));

    await waitFor(() => expect(location()).toBe('/curation-lims?ordering=library_id&page=1'));
    const first = [...data.tables.curation_lims].sort((a, b) =>
      (a.library_id ?? '').localeCompare(b.library_id ?? '')
    )[0];
    expect(await screen.findByText(first.library_id ?? '')).toBeTruthy();
  });

  it('opens a library when its row is clicked', async () => {
    renderPage('/curation-lims', '/curation-lims', <CurationLimsPage />);
    const libraryId = data.tables.curation_lims[0].library_id ?? '';

    await userEvent.click(await screen.findByText(libraryId));

    expect(location()).toBe(`/libraries/${libraryId}`);
  });

  it('only ever shows rows that pass the curation filter', () => {
    expect(data.tables.curation_lims.every(isCurationRow)).toBe(true);
  });
});

describe('LimsTablesPage', () => {
  it('shows the chosen table with a tab for each of the other six', async () => {
    renderPage('/lims/dawson_lims', '/lims/:tableId', <LimsTablesPage />);

    expect(header()).toBe('LIMS tables');
    await expectItemCount(data.tables.dawson_lims.length);
    expect(screen.getByText(/Listing of Dawson Research Group LIMS metadata/)).toBeTruthy();

    const tabLabels = LIMS_TABLES.filter((table) => table.id !== 'curation_lims').map(
      (table) => table.label
    );
    for (const label of tabLabels) {
      expect(screen.getByRole('button', { name: new RegExp(`^${label}`) })).toBeTruthy();
    }
  });

  it('switches tables from the tabs', async () => {
    renderPage('/lims/lims', '/lims/:tableId', <LimsTablesPage />);
    await expectItemCount(data.tables.lims.length);

    await userEvent.click(screen.getByRole('button', { name: /^External LIMS/ }));

    expect(location()).toBe('/lims/external_lims');
    await expectItemCount(data.tables.external_lims.length);
  });

  it('shows the accreditation label column', async () => {
    renderPage('/lims/accreditation_lims', '/lims/:tableId', <LimsTablesPage />);

    await expectItemCount(data.tables.accreditation_lims.length);
    expect(screen.getByRole('button', { name: /^Label/ })).toBeTruthy();
  });

  it('searches the table from the URL', async () => {
    const target = data.tables.lims[3];
    renderPage(`/lims/lims?search=${target.library_id}`, '/lims/:tableId', <LimsTablesPage />);

    await expectItemCount(
      data.tables.lims.filter((row) => row.library_id === target.library_id).length
    );
  });

  it('shows not found for an unknown table', async () => {
    renderPage('/lims/not_a_table', '/lims/:tableId', <LimsTablesPage />);

    expect(await screen.findByText('Table not found')).toBeTruthy();
    expect(screen.queryByText(/^\d+ items?$/)).toBeNull();
  });

  it('sends curation_lims to its own page', () => {
    renderPage('/lims/curation_lims', '/lims/:tableId', <LimsTablesPage />);

    expect(location()).toBe('/curation-lims');
  });
});

describe('LibraryDetailPage', () => {
  it("shows a library's key facts and its rows in every table that has it", async () => {
    const row = data.tables.accreditation_lims[0];
    const libraryId = row.library_id ?? '';
    renderPage(`/libraries/${libraryId}`, '/libraries/:libraryId', <LibraryDetailPage />);

    expect(await screen.findByRole('heading', { name: libraryId })).toBeTruthy();
    expect(header()).toBe(`Overview / ${libraryId}`);
    expect(screen.getAllByText(row.internal_subject_id ?? '—').length).toBeGreaterThan(0);
    expect(screen.getAllByText(row.project_id ?? '').length).toBeGreaterThan(0);

    const tablesWithLibrary = LIMS_TABLES.filter((table) =>
      data.tables[table.id].some((entry) => entry.library_id === libraryId)
    );
    expect(tablesWithLibrary.map((table) => table.id)).toContain('accreditation_lims');
    for (const table of tablesWithLibrary) {
      expect(screen.getByRole('region', { name: table.label })).toBeTruthy();
    }
    const sections = screen.getAllByRole('region').filter((region) => region.tagName === 'SECTION');
    expect(sections).toHaveLength(tablesWithLibrary.length);
  });

  it('shows not found for an unknown library', async () => {
    renderPage('/libraries/L0000000', '/libraries/:libraryId', <LibraryDetailPage />);

    expect(await screen.findByText('Library not found')).toBeTruthy();
  });
});
