/**
 * In-memory filtering, sorting and paging over LIMS rows: what the real API will do server-side.
 * Pure functions, so the behaviour is unit-tested independently of the mock data.
 */
import { LIMS_SEARCH_KEYS, type LimsColumn, type LimsRow, type LimsTable } from '../data/tables';
import type { LimsFilters, LimsFilterValue, ListLimsRowsParams, PaginatedResponse } from './types';

export const DEFAULT_ROWS_PER_PAGE = 10;

/** dbt's `order by sequencing_run_date desc nulls last, library_id desc`. */
export const DEFAULT_ORDERING = ['-sequencing_run_date', '-library_id'];

const RANGE_FILTER_RE = /^(.+)\[(gte|lte)\]$/;

function toValues(value: LimsFilterValue): string[] {
  if (value === undefined) return [];
  const values: readonly string[] = typeof value === 'string' ? [value] : value;
  return values
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/** Search terms from a search string: split on commas and whitespace, lower-cased. */
export function parseSearchTerms(search: string | undefined): string[] {
  return (search ?? '')
    .split(/[\s,]+/)
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean);
}

export function matchesSearch(row: LimsRow, terms: readonly string[]): boolean {
  if (terms.length === 0) return true;
  return LIMS_SEARCH_KEYS.some((key) => {
    const value = row[key]?.toLowerCase();
    return value !== undefined && terms.some((term) => value.includes(term));
  });
}

/** The comparable date part of a date or datetime cell. */
function datePart(value: string | null, column: LimsColumn): string | null {
  if (value === null) return null;
  return column.type === 'datetime' ? value.slice(0, 10) : value;
}

/**
 * Keep the rows matching every filter. Equality filters match case-insensitively against any of
 * their values; range filters (`<column>[gte|lte]`) apply to date and datetime columns. Filters on
 * columns the table does not have are ignored.
 */
export function applyFilters(
  rows: readonly LimsRow[],
  filters: LimsFilters | undefined,
  columns: readonly LimsColumn[]
): LimsRow[] {
  const columnsByKey = new Map(columns.map((column) => [column.key, column]));
  const predicates: ((row: LimsRow) => boolean)[] = [];

  for (const [key, rawValue] of Object.entries(filters ?? {})) {
    const values = toValues(rawValue);
    if (values.length === 0) continue;

    const range = RANGE_FILTER_RE.exec(key);
    if (range) {
      const column = columnsByKey.get(range[1]);
      if (!column || column.type === 'string') continue;
      const bound = values[0];
      const isLower = range[2] === 'gte';
      predicates.push((row) => {
        const cell = datePart(row[column.key], column);
        if (cell === null) return false;
        return isLower ? cell >= bound : cell <= bound;
      });
      continue;
    }

    if (!columnsByKey.has(key)) continue;
    const wanted = new Set(values.map((value) => value.toLowerCase()));
    predicates.push((row) => {
      const cell = row[key];
      return cell !== null && wanted.has(cell.toLowerCase());
    });
  }

  return rows.filter((row) => predicates.every((predicate) => predicate(row)));
}

function compareCells(a: string | null, b: string | null, descending: boolean): number {
  // Nulls last in either direction, as `nulls last` in the models.
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const order = a.localeCompare(b);
  return descending ? -order : order;
}

/**
 * Sort by `ordering` (`column` or `-column`), then by the default order to break ties. An ordering
 * on a column the table does not have falls back to the default order.
 */
export function sortRows(
  rows: readonly LimsRow[],
  ordering: string | undefined,
  columns: readonly LimsColumn[]
): LimsRow[] {
  const keys = new Set(columns.map((column) => column.key));
  const requested = ordering?.trim();
  const field = requested?.replace(/^-/, '');
  const orderings = [
    ...(requested && field && keys.has(field) ? [requested] : []),
    ...DEFAULT_ORDERING,
  ].map((entry) => ({ key: entry.replace(/^-/, ''), descending: entry.startsWith('-') }));

  return [...rows].sort((a, b) => {
    for (const { key, descending } of orderings) {
      const order = compareCells(a[key] ?? null, b[key] ?? null, descending);
      if (order !== 0) return order;
    }
    return 0;
  });
}

export function paginate<T>(
  rows: readonly T[],
  page: number | undefined,
  rowsPerPage: number | undefined
): PaginatedResponse<T> {
  const size = Math.max(1, Math.floor(rowsPerPage ?? DEFAULT_ROWS_PER_PAGE));
  const current = Math.max(1, Math.floor(page ?? 1));
  return {
    results: rows.slice((current - 1) * size, current * size),
    pagination: { count: rows.length, page: current, rowsPerPage: size },
  };
}

/** Search, filter, sort and page a table's rows. */
export function queryLimsRows(
  rows: readonly LimsRow[],
  table: LimsTable,
  params: ListLimsRowsParams = {}
): PaginatedResponse<LimsRow> {
  const terms = parseSearchTerms(params.search);
  const searched = terms.length > 0 ? rows.filter((row) => matchesSearch(row, terms)) : rows;
  const filtered = applyFilters(searched, params.filters, table.columns);
  const sorted = sortRows(filtered, params.ordering, table.columns);
  return paginate(sorted, params.page, params.rowsPerPage);
}
