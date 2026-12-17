import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateMockLims } from '../../data/mock/generate';
import { LIMS_TABLES } from '../../data/tables';
import { getLibrary, getLimsSummary, listLimsRows, LimsNotFoundError } from '..';
import { setMockLimsData } from '../mock-db';

const data = generateMockLims({ now: new Date('2026-12-18T09:30:00Z') });

beforeAll(() => setMockLimsData(data));
afterAll(() => setMockLimsData(null));

describe('listLimsRows', () => {
  it('returns an OrcaBus-style page of a table', async () => {
    const response = await listLimsRows('curation_lims', { page: 2, rowsPerPage: 20 });

    expect(response.pagination).toEqual({
      count: data.tables.curation_lims.length,
      page: 2,
      rowsPerPage: 20,
    });
    expect(response.results).toEqual(data.tables.curation_lims.slice(20, 40));
  });

  it('applies search, filters and ordering', async () => {
    const target = data.tables.lims[5];
    const response = await listLimsRows('lims', {
      search: target.library_id ?? '',
      filters: { project_id: target.project_id ?? '' },
      ordering: '-load_datetime',
    });

    expect(response.results.map((row) => row.library_id)).toContain(target.library_id);
    expect(response.results.every((row) => row.project_id === target.project_id)).toBe(true);
  });

  it('rejects an unknown table with a 404', async () => {
    await expect(listLimsRows('nope')).rejects.toBeInstanceOf(LimsNotFoundError);
    await expect(listLimsRows('nope')).rejects.toMatchObject({ status: 404 });
  });
});

describe('getLibrary', () => {
  it("collects a library's rows from every table that has it", async () => {
    const accredited = data.tables.accreditation_lims[0];
    const libraryId = accredited.library_id ?? '';
    const library = await getLibrary(libraryId);

    expect(library?.libraryId).toBe(libraryId);
    const tableIds = library?.tables.map((entry) => entry.tableId) ?? [];
    expect(tableIds).toContain('lims');
    expect(tableIds).toContain('accreditation_lims');
    for (const { tableId, rows } of library?.tables ?? []) {
      expect(rows).toEqual(data.tables[tableId].filter((row) => row.library_id === libraryId));
    }
    expect(library?.latest.library_id).toBe(libraryId);
    expect(library?.sequencingRunIds).toContain(accredited.sequencing_run_id);
  });

  it('lists a topped-up library under every run', async () => {
    const topup = data.tables.lims.find((row) => row.alias_library_id !== null);
    const library = await getLibrary(topup?.library_id ?? '');

    expect(library?.sequencingRunIds.length).toBeGreaterThanOrEqual(2);
  });

  it('finds an external library', async () => {
    const external = data.tables.external_lims[0];
    const library = await getLibrary(external.library_id ?? '');

    expect(library?.tables.map((entry) => entry.tableId)).toEqual(['external_lims']);
  });

  it('returns null for a library no table has', async () => {
    expect(await getLibrary('L0000000')).toBeNull();
  });
});

describe('getLimsSummary', () => {
  it('counts rows and libraries per table, in registry order', async () => {
    const summary = await getLimsSummary();

    expect(summary.asOf).toBe(data.now);
    expect(summary.tables.map((table) => table.id)).toEqual(LIMS_TABLES.map((table) => table.id));
    for (const table of summary.tables) {
      const rows = data.tables[table.id];
      expect(table.rowCount).toBe(rows.length);
      expect(table.libraryCount).toBe(new Set(rows.map((row) => row.library_id)).size);
      expect(table.latestLoad).toBe(
        rows
          .map((row) => row.load_datetime ?? '')
          .sort()
          .at(-1)
      );
    }
  });

  it('counts distinct libraries loaded in the last 7 and 30 days', async () => {
    const summary = await getLimsSummary();
    const nowMs = new Date(data.now).getTime();
    const loadedSince = (days: number) =>
      new Set(
        Object.values(data.tables)
          .flat()
          .filter((row) => new Date(row.load_datetime ?? 0).getTime() >= nowMs - days * 86_400_000)
          .map((row) => row.library_id)
      ).size;

    expect(summary.librariesLoadedLast7Days).toBe(loadedSince(7));
    expect(summary.librariesLoadedLast30Days).toBe(loadedSince(30));
    expect(summary.librariesLoadedLast7Days).toBeGreaterThan(0);
    expect(summary.librariesLoadedLast30Days).toBeGreaterThanOrEqual(
      summary.librariesLoadedLast7Days
    );
  });

  it('lists the ten most recent loads, newest first', async () => {
    const { recentLoads } = await getLimsSummary();
    const loads = recentLoads.map((row) => row.load_datetime ?? '');

    expect(recentLoads).toHaveLength(10);
    expect(loads).toEqual([...loads].sort().reverse());
  });
});
