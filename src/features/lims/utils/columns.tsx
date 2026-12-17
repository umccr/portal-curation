import type { ReactNode } from 'react';
import type { Column } from '@/components/tables/DataTable';
import type { SimpleTableColumn } from '@/components/tables/SimpleTable';
import { PillTag, type PillTagVariant } from '@/components/ui/PillTag';
import type { SortDirection } from '@/hooks/useQueryParams';
import { orderByParam } from '@/utils/queryParams';
import { formatCalendarDate, formatTableDate } from '@/utils/timeFormat';
import { LibraryLink } from '../components/LibraryLink';
import type { LimsColumn, LimsRow, LimsTable } from '../data/tables';

/** Identifier columns: monospaced, with a copy button in the data tables. */
const ID_COLUMNS = new Set([
  'sequencing_run_id',
  'library_id',
  'alias_library_id',
  'internal_subject_id',
  'external_subject_id',
  'sample_id',
  'external_sample_id',
  'experiment_id',
]);

const QUALITY_VARIANTS: Record<string, PillTagVariant> = {
  good: 'green',
  borderline: 'amber',
  poor: 'red',
  'very-poor': 'red',
};

const EMPTY = <span className='text-neutral-400 dark:text-[#9dabb9]/60'>—</span>;

/** A LIMS cell for display: dates formatted, nulls as a dash, quality as a pill. */
export function renderLimsCell(column: LimsColumn, value: string | null): ReactNode {
  if (value === null || value === '') return EMPTY;

  if (column.type === 'date') return formatCalendarDate(value);
  if (column.type === 'datetime') return formatTableDate(value);

  if (column.key === 'quality') {
    return <PillTag variant={QUALITY_VARIANTS[value] ?? 'neutral'}>{value}</PillTag>;
  }

  if (column.key === 'library_id') {
    return (
      <span className='font-mono text-xs font-medium text-blue-600 dark:text-[#137fec]'>
        {value}
      </span>
    );
  }

  if (ID_COLUMNS.has(column.key)) return <span className='font-mono text-xs'>{value}</span>;

  return value;
}

export interface LimsSortState {
  getOrderDirection: (field: string) => SortDirection | undefined;
  setOrderBy: (ordering: string) => void;
}

/** DataTable columns for a registry table, sorted server-side through `ordering`. */
export function buildLimsColumns(table: LimsTable, sort: LimsSortState): Column<LimsRow>[] {
  return table.columns.map((column) => ({
    key: column.key,
    header: column.label,
    sortable: true,
    sortDirection: sort.getOrderDirection(column.key),
    // Dates read newest-first; text columns A–Z.
    defaultSortDirection: column.type === 'string' ? 'asc' : 'desc',
    onSort: (direction) => sort.setOrderBy(orderByParam(direction, column.key)),
    copyable: ID_COLUMNS.has(column.key),
    render: (row) =>
      column.key === 'library_id' && row.library_id ? (
        <LibraryLink libraryId={row.library_id} />
      ) : (
        renderLimsCell(column, row[column.key] ?? null)
      ),
  }));
}

/** SimpleTable columns for a registry table (read-only, no sorting). */
export function buildSimpleLimsColumns(
  columns: readonly LimsColumn[]
): SimpleTableColumn<LimsRow>[] {
  return columns.map((column) => ({
    key: column.key,
    header: column.label,
    render: (row) => renderLimsCell(column, row[column.key] ?? null),
  }));
}
