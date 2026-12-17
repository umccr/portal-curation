import type { LimsMart, LimsRow, LimsTableId } from '../data/tables';

/** OrcaBus API pagination block. */
export interface Pagination {
  count: number;
  page: number;
  rowsPerPage: number;
}

export interface PaginatedResponse<T> {
  results: T[];
  pagination: Pagination;
}

/** One filter's value(s); several values match any of them. Empty values are ignored. */
export type LimsFilterValue = string | readonly string[] | undefined;

/**
 * Column filters, keyed by warehouse column name. A date or datetime column also takes a range as
 * `<column>[gte]` / `<column>[lte]` with `YYYY-MM-DD` dates (inclusive), as the OrcaBus APIs do.
 */
export type LimsFilters = Record<string, LimsFilterValue>;

export interface ListLimsRowsParams {
  /** 1-indexed page. Default 1. */
  page?: number;
  /** Default 10. */
  rowsPerPage?: number;
  /**
   * Free text matched (case-insensitive substring) against the library, subject and sample IDs.
   * Several terms, separated by commas or whitespace, match any of them.
   */
  search?: string;
  filters?: LimsFilters;
  /** Column to sort by, `-column` for descending. Default: run date then library ID, descending. */
  ordering?: string;
}

export interface LimsTableSummary {
  id: LimsTableId;
  label: string;
  mart: LimsMart;
  rowCount: number;
  libraryCount: number;
  /** Most recent `load_datetime` in the table. */
  latestLoad: string | null;
}

export interface LimsSummary {
  /** The time the counts below are relative to. */
  asOf: string;
  tables: LimsTableSummary[];
  /** Distinct libraries with a row loaded in the last 7 / 30 days, across every table. */
  librariesLoadedLast7Days: number;
  librariesLoadedLast30Days: number;
  /** The most recently loaded rows of the centre and external LIMS, newest first. */
  recentLoads: LimsRow[];
}

export interface LibraryTableRows {
  tableId: LimsTableId;
  rows: LimsRow[];
}

export interface LibraryDetail {
  libraryId: string;
  /** The library's most recently loaded row in `lims` (or `external_lims`). */
  latest: LimsRow;
  /** Every sequencing run the library has a row for, newest first. */
  sequencingRunIds: string[];
  /** The library's rows in each table that has any, in registry order. */
  tables: LibraryTableRows[];
}

/** Thrown for a table the API does not serve; carries a 404 like the real API would. */
export class LimsNotFoundError extends Error {
  readonly status = 404;

  constructor(message: string) {
    super(message);
    this.name = 'LimsNotFoundError';
  }
}
