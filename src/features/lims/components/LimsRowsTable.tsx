import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { DataTable } from '@/components/tables/DataTable';
import type { LimsTable } from '../data/tables';
import type { ListLimsRowsParams } from '../api';
import { useLimsRows } from '../hooks/useLims';
import { buildLimsColumns, type LimsSortState } from '../utils/columns';

interface LimsRowsTableProps extends LimsSortState {
  table: LimsTable;
  params: ListLimsRowsParams;
  page: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
}

/**
 * A LIMS table's rows in a DataTable: server-side (API) search, filters, sorting and paging, the
 * shared density toggle, and a per-table column chooser remembered in localStorage. Clicking a row
 * opens its library.
 */
export function LimsRowsTable({
  table,
  params,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  getOrderDirection,
  setOrderBy,
}: LimsRowsTableProps) {
  const navigate = useNavigate();
  const { data, isFetching, refetch } = useLimsRows(table.id, params);

  const columns = useMemo(
    () => buildLimsColumns(table, { getOrderDirection, setOrderBy }),
    [table, getOrderDirection, setOrderBy]
  );

  return (
    <DataTable
      data={data?.results ?? []}
      columns={columns}
      isLoading={isFetching}
      loadingRows={Math.min(rowsPerPage, 10)}
      onRefresh={() => void refetch()}
      onRowClick={(row) => {
        if (row.library_id) void navigate(`/libraries/${encodeURIComponent(row.library_id)}`);
      }}
      emptyMessage={`No ${table.label} rows match`}
      persistSettings={{ key: `lims.${table.id}` }}
      paginationProps={{
        page,
        pageSize: rowsPerPage,
        onPageChange,
        onPageSizeChange: onRowsPerPageChange,
        totalItems: data?.pagination.count ?? 0,
      }}
    />
  );
}
