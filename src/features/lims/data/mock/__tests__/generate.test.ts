import { describe, expect, it } from 'vitest';
import { LIMS_TABLES, LIMS_TABLE_IDS, type LimsRow } from '../../tables';
import { MOCK_SEED, generateMockLims, isCurationRow } from '../generate';
import { Rng, mulberry32 } from '../prng';
import { GROUP_OWNERS, MOCK_OWNERS, MOCK_PROJECTS } from '../vocabulary';

const NOW = new Date('2026-12-18T09:30:00Z');
const data = generateMockLims({ now: NOW });
const allRows = Object.values(data.tables).flat();
const rowKey = (row: LimsRow) => `${row.library_id}|${row.sequencing_run_id}`;

describe('mulberry32', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const c = mulberry32(43);
    const first = Array.from({ length: 5 }, () => a());

    expect(Array.from({ length: 5 }, () => b())).toEqual(first);
    expect(Array.from({ length: 5 }, () => c())).not.toEqual(first);
    for (const value of first) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('keeps Rng helpers in range', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 200; i += 1) {
      const value = rng.int(3, 5);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(5);
    }
    expect(new Set(rng.sample([1, 2, 3, 4], 3)).size).toBe(3);
    expect(rng.sample([1, 2], 5)).toHaveLength(2);
  });
});

describe('generateMockLims', () => {
  it('is deterministic for the same seed and now', () => {
    expect(generateMockLims({ now: NOW })).toEqual(data);
    expect(generateMockLims({ seed: MOCK_SEED, now: new Date(NOW) })).toEqual(data);
  });

  it('gives different data for a different seed', () => {
    expect(generateMockLims({ seed: MOCK_SEED + 1, now: NOW }).tables.lims).not.toEqual(
      data.tables.lims
    );
  });

  it('changes only the dates when now moves', () => {
    const later = generateMockLims({ now: new Date('2027-03-01T09:30:00Z') });
    const stripDates = (rows: LimsRow[]) =>
      rows.map(({ sequencing_run_id, sequencing_run_date, load_datetime, ...rest }) => ({
        ...rest,
        run: sequencing_run_id?.slice(7),
        hasDate: sequencing_run_date !== null && load_datetime !== null,
      }));

    for (const id of LIMS_TABLE_IDS) {
      expect(stripDates(later.tables[id]), id).toEqual(stripDates(data.tables[id]));
    }
  });

  it('fills every registered table with rows that have exactly its columns', () => {
    for (const table of LIMS_TABLES) {
      const rows = data.tables[table.id];
      expect(rows.length, table.id).toBeGreaterThan(0);
      for (const row of rows) {
        expect(Object.keys(row), table.id).toEqual(table.columns.map((column) => column.key));
      }
    }
  });

  it('spreads roughly 400–600 libraries across the tables', () => {
    const libraries = new Set(allRows.map((row) => row.library_id));

    expect(libraries.size).toBeGreaterThanOrEqual(400);
    expect(libraries.size).toBeLessThanOrEqual(600);
  });

  it('uses only obviously synthetic identifiers', () => {
    const patterns: Record<string, RegExp> = {
      library_id: /^L99\d{5}$/,
      alias_library_id: /^L99\d{5}_topup$/,
      internal_subject_id: /^SBJ9\d{4}$/,
      external_subject_id: /^MOCK-EXT-\d{4}$/,
      sample_id: /^MOCK-S\d{5}$/,
      external_sample_id: /^MOCK-ES\d{5}$/,
      experiment_id: /^MOCK-EXP-\d{3}$/,
      sequencing_run_id: /^\d{6}_MOCK0\d_\d{4}_AMOCKFLOWX$/,
      truseq_index: /^MOCKIDX-[A-H]\d{2}$/,
    };

    for (const row of allRows) {
      for (const [key, pattern] of Object.entries(patterns)) {
        const value = row[key];
        if (value !== null) expect(value, key).toMatch(pattern);
      }
    }
  });

  it('draws projects and owners only from the invented lists', () => {
    const projects = new Set(MOCK_PROJECTS.map((project) => project.id));
    const owners = new Set(MOCK_OWNERS);

    for (const row of allRows) {
      expect(projects.has(row.project_id ?? '')).toBe(true);
      expect(owners.has(row.owner_id ?? '')).toBe(true);
    }
  });

  it('dates each run by its ID and loads each row after its run, before now', () => {
    for (const row of allRows) {
      const runDate = row.sequencing_run_date ?? '';
      expect(row.sequencing_run_id?.slice(0, 6)).toBe(runDate.slice(2).replaceAll('-', ''));
      expect(row.load_datetime && row.load_datetime > runDate).toBe(true);
      expect(new Date(row.load_datetime ?? '').getTime()).toBeLessThan(NOW.getTime());
    }
  });

  it('orders rows like the models: run date, then library ID, descending', () => {
    for (const id of LIMS_TABLE_IDS) {
      const rows = data.tables[id];
      for (let i = 1; i < rows.length; i += 1) {
        const previous = `${rows[i - 1].sequencing_run_date}|${rows[i - 1].library_id}`;
        const current = `${rows[i].sequencing_run_date}|${rows[i].library_id}`;
        expect(previous >= current, id).toBe(true);
      }
    }
  });

  it('makes curation_lims the curation filter over lims', () => {
    expect(data.tables.curation_lims).toEqual(data.tables.lims.filter(isCurationRow));
    expect(data.tables.curation_lims.length).toBeLessThan(data.tables.lims.length);
  });

  it('applies the curation model filter', () => {
    const base = data.tables.curation_lims[0];
    expect(isCurationRow(base)).toBe(true);
    expect(isCurationRow({ ...base, type: '10X' })).toBe(false);
    expect(isCurationRow({ ...base, type: 'MethylSeq' })).toBe(false);
    expect(isCurationRow({ ...base, assay: 'Mock10X-GEX' })).toBe(false);
    expect(isCurationRow({ ...base, assay: 'CRISPR' })).toBe(false);
    expect(isCurationRow({ ...base, workflow: 'qc' })).toBe(false);
    expect(isCurationRow({ ...base, workflow: 'germline only' })).toBe(true);
    expect(isCurationRow({ ...base, sequencing_run_id: null })).toBe(false);
  });

  it('builds the accreditation and research-group tables from lims rows', () => {
    const lims = new Set(data.tables.lims.map(rowKey));

    for (const row of data.tables.accreditation_lims) {
      expect(lims.has(rowKey(row))).toBe(true);
      expect(['clinical', 'control_germline', 'control_somatic', 'ptc']).toContain(row.label);
    }
    for (const [tableId, owner] of Object.entries(GROUP_OWNERS)) {
      const rows = data.tables[tableId as keyof typeof GROUP_OWNERS];
      expect(rows.every((row) => row.owner_id === owner && lims.has(rowKey(row)))).toBe(true);
    }
  });

  it('keeps external libraries out of the centre tables', () => {
    const centre = new Set(data.tables.lims.map((row) => row.library_id));

    expect(data.tables.external_lims.every((row) => !centre.has(row.library_id))).toBe(true);
    expect(data.tables.external_lims.every((row) => row.alias_library_id === null)).toBe(true);
  });

  it('has some recent loads for the overview', () => {
    const weekAgo = new Date(NOW.getTime() - 7 * 86_400_000).toISOString();
    expect(allRows.some((row) => (row.load_datetime ?? '') >= weekAgo)).toBe(true);
  });
});
