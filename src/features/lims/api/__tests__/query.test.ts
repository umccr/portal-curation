import { describe, expect, it } from 'vitest';
import { LIMS_COLUMNS, getLimsTable, type LimsRow } from '../../data/tables';
import {
  applyFilters,
  matchesSearch,
  paginate,
  parseSearchTerms,
  queryLimsRows,
  sortRows,
} from '../query';

/** A row with every column null except those given. */
function row(values: Record<string, string | null>): LimsRow {
  return {
    ...Object.fromEntries(LIMS_COLUMNS.map((column) => [column.key, null])),
    ...values,
  };
}

const rows: LimsRow[] = [
  row({
    library_id: 'L9900001',
    sample_id: 'MOCK-S00001',
    internal_subject_id: 'SBJ90001',
    workflow: 'clinical',
    type: 'WGS',
    project_id: 'MockTrialC',
    sequencing_run_date: '2026-01-10',
    load_datetime: '2026-01-12T03:00:00Z',
  }),
  row({
    library_id: 'L9900002',
    alias_library_id: 'L9900002_topup',
    external_subject_id: 'MOCK-EXT-0002',
    workflow: 'research',
    type: 'WTS',
    project_id: 'MockCohortA',
    sequencing_run_date: '2026-02-20',
    load_datetime: '2026-02-21T23:30:00Z',
  }),
  row({
    library_id: 'L9900003',
    external_sample_id: 'MOCK-ES00003',
    workflow: 'research',
    type: 'WGS',
    project_id: 'MockCohortA',
    sequencing_run_date: '2026-03-05',
    load_datetime: '2026-03-06T08:00:00Z',
  }),
  row({
    library_id: 'L9900004',
    workflow: null,
    type: 'ctDNA',
    project_id: 'DemoPanelD',
    sequencing_run_date: null,
    load_datetime: null,
  }),
];

const ids = (result: LimsRow[]) => result.map((entry) => entry.library_id);

describe('parseSearchTerms', () => {
  it('splits on commas and whitespace and lower-cases', () => {
    expect(parseSearchTerms(' L9900001, sbj90001  MOCK-ES ')).toEqual([
      'l9900001',
      'sbj90001',
      'mock-es',
    ]);
    expect(parseSearchTerms(undefined)).toEqual([]);
    expect(parseSearchTerms(' , ')).toEqual([]);
  });
});

describe('matchesSearch', () => {
  it('matches library, alias, subject and sample IDs case-insensitively by substring', () => {
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['l9900001'])))).toEqual(['L9900001']);
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['topup'])))).toEqual(['L9900002']);
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['sbj9000'])))).toEqual(['L9900001']);
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['mock-ext'])))).toEqual(['L9900002']);
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['mock-es0'])))).toEqual(['L9900003']);
  });

  it('matches any of several terms', () => {
    expect(ids(rows.filter((entry) => matchesSearch(entry, ['l9900001', 'l9900003'])))).toEqual([
      'L9900001',
      'L9900003',
    ]);
  });

  it('does not search non-identifier columns', () => {
    expect(rows.filter((entry) => matchesSearch(entry, ['mockcohorta']))).toEqual([]);
  });
});

describe('applyFilters', () => {
  it('matches equality filters case-insensitively, any of several values', () => {
    expect(ids(applyFilters(rows, { workflow: 'Research' }, LIMS_COLUMNS))).toEqual([
      'L9900002',
      'L9900003',
    ]);
    expect(ids(applyFilters(rows, { type: ['WTS', 'ctDNA'] }, LIMS_COLUMNS))).toEqual([
      'L9900002',
      'L9900004',
    ]);
    expect(ids(applyFilters(rows, { type: 'WGS,WTS' }, LIMS_COLUMNS))).toEqual([
      'L9900001',
      'L9900002',
      'L9900003',
    ]);
  });

  it('combines filters with AND', () => {
    expect(
      ids(
        applyFilters(
          rows,
          { workflow: 'research', project_id: 'MockCohortA', type: 'WGS' },
          LIMS_COLUMNS
        )
      )
    ).toEqual(['L9900003']);
  });

  it('applies inclusive date ranges to date and datetime columns', () => {
    expect(
      ids(
        applyFilters(
          rows,
          { 'sequencing_run_date[gte]': '2026-02-20', 'sequencing_run_date[lte]': '2026-03-05' },
          LIMS_COLUMNS
        )
      )
    ).toEqual(['L9900002', 'L9900003']);
    expect(ids(applyFilters(rows, { 'load_datetime[lte]': '2026-02-21' }, LIMS_COLUMNS))).toEqual([
      'L9900001',
      'L9900002',
    ]);
  });

  it('never matches a null cell', () => {
    expect(
      ids(applyFilters(rows, { 'sequencing_run_date[gte]': '2000-01-01' }, LIMS_COLUMNS))
    ).not.toContain('L9900004');
    expect(ids(applyFilters(rows, { workflow: 'clinical,research' }, LIMS_COLUMNS))).not.toContain(
      'L9900004'
    );
  });

  it('ignores empty values, unknown columns and ranges on text columns', () => {
    expect(applyFilters(rows, { workflow: '', type: [], other: 'x' }, LIMS_COLUMNS)).toEqual(rows);
    expect(applyFilters(rows, { 'workflow[gte]': 'z' }, LIMS_COLUMNS)).toEqual(rows);
    expect(applyFilters(rows, undefined, LIMS_COLUMNS)).toEqual(rows);
  });
});

describe('sortRows', () => {
  it('defaults to run date then library ID, descending, nulls last', () => {
    expect(ids(sortRows(rows, undefined, LIMS_COLUMNS))).toEqual([
      'L9900003',
      'L9900002',
      'L9900001',
      'L9900004',
    ]);
  });

  it('sorts ascending by a column, nulls still last', () => {
    expect(ids(sortRows(rows, 'sequencing_run_date', LIMS_COLUMNS))).toEqual([
      'L9900001',
      'L9900002',
      'L9900003',
      'L9900004',
    ]);
    expect(ids(sortRows(rows, 'workflow', LIMS_COLUMNS))).toEqual([
      'L9900001',
      'L9900003',
      'L9900002',
      'L9900004',
    ]);
  });

  it('sorts descending with a leading minus, breaking ties by the default order', () => {
    expect(ids(sortRows(rows, '-project_id', LIMS_COLUMNS))).toEqual([
      'L9900001',
      'L9900003',
      'L9900002',
      'L9900004',
    ]);
  });

  it('falls back to the default order for an unknown column', () => {
    expect(sortRows(rows, '-nope', LIMS_COLUMNS)).toEqual(sortRows(rows, undefined, LIMS_COLUMNS));
  });

  it('does not mutate its input', () => {
    const copy = [...rows];
    sortRows(rows, 'library_id', LIMS_COLUMNS);
    expect(rows).toEqual(copy);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 23 }, (_, index) => index + 1);

  it('returns the requested 1-indexed page with the total count', () => {
    expect(paginate(items, 2, 10)).toEqual({
      results: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      pagination: { count: 23, page: 2, rowsPerPage: 10 },
    });
    expect(paginate(items, 3, 10).results).toEqual([21, 22, 23]);
  });

  it('defaults to page 1 of 10 and returns an empty page past the end', () => {
    expect(paginate(items, undefined, undefined).pagination).toEqual({
      count: 23,
      page: 1,
      rowsPerPage: 10,
    });
    expect(paginate(items, 9, 10).results).toEqual([]);
  });

  it('clamps nonsense page and size values', () => {
    expect(paginate(items, 0, 0).pagination).toEqual({ count: 23, page: 1, rowsPerPage: 1 });
    expect(paginate(items, -3, 5).results).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('queryLimsRows', () => {
  it('searches, filters, sorts and pages in one call', () => {
    const table = getLimsTable('lims');
    if (!table) throw new Error('lims is registered');

    const result = queryLimsRows(rows, table, {
      search: 'L99',
      filters: { type: 'WGS' },
      ordering: 'library_id',
      page: 1,
      rowsPerPage: 1,
    });

    expect(ids(result.results)).toEqual(['L9900001']);
    expect(result.pagination).toEqual({ count: 2, page: 1, rowsPerPage: 1 });
  });
});
