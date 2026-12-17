import { describe, expect, it } from 'vitest';
import {
  CURATION_TABLE_ID,
  LIMS_COLUMNS,
  LIMS_SEARCH_KEYS,
  LIMS_TABLES,
  LIMS_TABLE_IDS,
  OTHER_LIMS_TABLES,
  getLimsTable,
  isLimsTableId,
  limsTablePath,
} from '../tables';

describe('LIMS table registry', () => {
  it('registers each warehouse LIMS table once, in LIMS_TABLE_IDS order', () => {
    const ids = LIMS_TABLES.map((table) => table.id);

    expect(ids).toEqual([...LIMS_TABLE_IDS]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([
      'curation_lims',
      'lims',
      'accreditation_lims',
      'dawson_lims',
      'grimmond_lims',
      'tothill_lims',
      'external_lims',
    ]);
  });

  it('gives every table a label, mart and description', () => {
    for (const table of LIMS_TABLES) {
      expect(table.label.trim()).not.toBe('');
      expect(table.mart.trim()).not.toBe('');
      expect(table.description.trim()).not.toBe('');
    }
    expect(new Set(LIMS_TABLES.map((table) => table.label)).size).toBe(LIMS_TABLES.length);
  });

  it('has unique column keys and labels within every table', () => {
    for (const table of LIMS_TABLES) {
      const keys = table.columns.map((column) => column.key);
      const labels = table.columns.map((column) => column.label);
      expect(new Set(keys).size, table.id).toBe(keys.length);
      expect(new Set(labels).size, table.id).toBe(labels.length);
    }
  });

  it('mirrors the 19 columns every LIMS mart model selects', () => {
    expect(LIMS_COLUMNS.map((column) => column.key)).toEqual([
      'sequencing_run_id',
      'sequencing_run_date',
      'library_id',
      'alias_library_id',
      'internal_subject_id',
      'external_subject_id',
      'sample_id',
      'external_sample_id',
      'experiment_id',
      'project_id',
      'owner_id',
      'workflow',
      'phenotype',
      'type',
      'assay',
      'quality',
      'source',
      'truseq_index',
      'load_datetime',
    ]);

    for (const table of LIMS_TABLES.filter(({ id }) => id !== 'accreditation_lims')) {
      expect(table.columns, table.id).toEqual(LIMS_COLUMNS);
    }
  });

  it('adds the manifest label in front of accreditation_lims columns', () => {
    const accreditation = getLimsTable('accreditation_lims');

    expect(accreditation?.columns[0]).toEqual({ key: 'label', label: 'Label', type: 'string' });
    expect(accreditation?.columns.slice(1)).toEqual(LIMS_COLUMNS);
  });

  it('types the date and datetime columns', () => {
    const types = Object.fromEntries(LIMS_COLUMNS.map((column) => [column.key, column.type]));

    expect(types.sequencing_run_date).toBe('date');
    expect(types.load_datetime).toBe('datetime');
    expect(LIMS_COLUMNS.filter((column) => column.type === 'string')).toHaveLength(17);
  });

  it('searches identifier columns that every table has', () => {
    const keys = new Set(LIMS_COLUMNS.map((column) => column.key));
    for (const key of LIMS_SEARCH_KEYS) expect(keys.has(key)).toBe(true);
  });

  it('looks tables up by id', () => {
    expect(getLimsTable('lims')?.label).toBe('Centre LIMS');
    expect(getLimsTable('nope')).toBeUndefined();
    expect(getLimsTable(undefined)).toBeUndefined();
    expect(isLimsTableId('external_lims')).toBe(true);
    expect(isLimsTableId('__proto__')).toBe(false);
  });

  it('routes curation_lims to its own page and the rest to the generic page', () => {
    expect(CURATION_TABLE_ID).toBe('curation_lims');
    expect(limsTablePath('curation_lims')).toBe('/curation-lims');
    expect(limsTablePath('dawson_lims')).toBe('/lims/dawson_lims');
    expect(OTHER_LIMS_TABLES.map((table) => table.id)).not.toContain('curation_lims');
    expect(OTHER_LIMS_TABLES).toHaveLength(6);
  });
});
