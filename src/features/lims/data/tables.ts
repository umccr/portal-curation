/**
 * Registry of the warehouse LIMS tables this app shows.
 *
 * Every page (overview tiles, the Curation LIMS table, the generic LIMS table page and library
 * detail) is driven from this list, so adding a table is one entry here plus its rows from the data
 * source (`src/features/lims/api/`).
 *
 * The columns mirror the final `select` of each table's dbt model in OrcaHouse
 * (`orcavault/models/mart/<mart>/<table>.sql`) and the descriptions come from the `_schema.yml`
 * beside it. Every one of these models casts to the same 19 columns; `accreditation_lims` adds a
 * leading `label` naming the manifest list a library was selected from.
 */

export type LimsColumnType = 'string' | 'date' | 'datetime';

export interface LimsColumn {
  /** Column name exactly as in the warehouse table. */
  key: string;
  label: string;
  type: LimsColumnType;
}

export const LIMS_TABLE_IDS = [
  'curation_lims',
  'lims',
  'accreditation_lims',
  'dawson_lims',
  'grimmond_lims',
  'tothill_lims',
  'external_lims',
] as const;

export type LimsTableId = (typeof LIMS_TABLE_IDS)[number];

/** dbt mart folder (`orcavault/models/mart/<mart>/`) the table's model lives in. */
export type LimsMart = 'curation' | 'centre' | 'dawson' | 'grimmond' | 'tothill' | 'external';

export interface LimsTable {
  id: LimsTableId;
  label: string;
  mart: LimsMart;
  description: string;
  columns: LimsColumn[];
}

/** A row of any LIMS table: column key to value; `null` where the warehouse has no value. */
export type LimsRow = Record<string, string | null>;

/** The 19 columns every LIMS mart model selects, in the models' order. */
export const LIMS_COLUMNS: LimsColumn[] = [
  { key: 'sequencing_run_id', label: 'Sequencing run ID', type: 'string' },
  { key: 'sequencing_run_date', label: 'Sequencing run date', type: 'date' },
  { key: 'library_id', label: 'Library ID', type: 'string' },
  { key: 'alias_library_id', label: 'Alias library ID', type: 'string' },
  { key: 'internal_subject_id', label: 'Internal subject ID', type: 'string' },
  { key: 'external_subject_id', label: 'External subject ID', type: 'string' },
  { key: 'sample_id', label: 'Sample ID', type: 'string' },
  { key: 'external_sample_id', label: 'External sample ID', type: 'string' },
  { key: 'experiment_id', label: 'Experiment ID', type: 'string' },
  { key: 'project_id', label: 'Project ID', type: 'string' },
  { key: 'owner_id', label: 'Owner ID', type: 'string' },
  { key: 'workflow', label: 'Workflow', type: 'string' },
  { key: 'phenotype', label: 'Phenotype', type: 'string' },
  { key: 'type', label: 'Type', type: 'string' },
  { key: 'assay', label: 'Assay', type: 'string' },
  { key: 'quality', label: 'Quality', type: 'string' },
  { key: 'source', label: 'Source', type: 'string' },
  { key: 'truseq_index', label: 'TruSeq index', type: 'string' },
  { key: 'load_datetime', label: 'Load datetime', type: 'datetime' },
];

/** Columns searched by the free-text search box: the library, subject and sample identifiers. */
export const LIMS_SEARCH_KEYS = [
  'library_id',
  'alias_library_id',
  'internal_subject_id',
  'external_subject_id',
  'sample_id',
  'external_sample_id',
] as const;

/** The curation team's own table, which has its own page; the rest share the generic page. */
export const CURATION_TABLE: LimsTable = {
  id: 'curation_lims',
  label: 'Curation LIMS',
  mart: 'curation',
  description: 'Listing of Centre Curation Team LIMS metadata in flat table model',
  columns: LIMS_COLUMNS,
};

export const CURATION_TABLE_ID = CURATION_TABLE.id;

export const LIMS_TABLES: LimsTable[] = [
  CURATION_TABLE,
  {
    id: 'lims',
    label: 'Centre LIMS',
    mart: 'centre',
    description: 'Listing of the Centre genomic sequencing LIMS metadata in flat table model',
    columns: LIMS_COLUMNS,
  },
  {
    id: 'accreditation_lims',
    label: 'Accreditation LIMS',
    mart: 'centre',
    description:
      'Listing of the Centre genomic sequencing Accreditation LIMS metadata in flat table model',
    columns: [{ key: 'label', label: 'Label', type: 'string' }, ...LIMS_COLUMNS],
  },
  {
    id: 'dawson_lims',
    label: 'Dawson LIMS',
    mart: 'dawson',
    description: 'Listing of Dawson Research Group LIMS metadata in flat table model',
    columns: LIMS_COLUMNS,
  },
  {
    id: 'grimmond_lims',
    label: 'Grimmond LIMS',
    mart: 'grimmond',
    description: 'Listing of Grimmond Research Group LIMS metadata in flat table model',
    columns: LIMS_COLUMNS,
  },
  {
    id: 'tothill_lims',
    label: 'Tothill LIMS',
    mart: 'tothill',
    description: 'Listing of Tothill Research Group LIMS metadata in flat table model',
    columns: LIMS_COLUMNS,
  },
  {
    id: 'external_lims',
    label: 'External LIMS',
    mart: 'external',
    description: 'Listing of externally sequenced LIMS metadata in flat table model',
    columns: LIMS_COLUMNS,
  },
];

const TABLES_BY_ID = new Map<string, LimsTable>(LIMS_TABLES.map((table) => [table.id, table]));

export function isLimsTableId(value: string | undefined): value is LimsTableId {
  return value !== undefined && TABLES_BY_ID.has(value);
}

/** The registry entry for `id`, or `undefined` for an unknown table. */
export function getLimsTable(id: string | undefined): LimsTable | undefined {
  return id === undefined ? undefined : TABLES_BY_ID.get(id);
}

/** Tables listed on the generic `/lims/:tableId` page, in registry order. */
export const OTHER_LIMS_TABLES = LIMS_TABLES.filter((table) => table.id !== CURATION_TABLE_ID);

/** Route of a table's page. */
export function limsTablePath(id: LimsTableId): string {
  return id === CURATION_TABLE_ID ? '/curation-lims' : `/lims/${id}`;
}
