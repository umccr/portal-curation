import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Table2 } from 'lucide-react';
import { FilterBar, type FilterBadge } from '@/components/tables/FilterBar';
import { Tabs } from '@/components/ui/Tabs';
import { PillTag } from '@/components/ui/PillTag';
import { useAppShellHeader } from '@/context/app-shell-context';
import {
  CURATION_TABLE_ID,
  OTHER_LIMS_TABLES,
  getLimsTable,
  limsTablePath,
  type LimsTable,
} from '../data/tables';
import { useLimsSummary } from '../hooks/useLims';
import { useLimsTableQueryParams } from '../hooks/useLimsTableQueryParams';
import { LimsRowsTable } from '../components/LimsRowsTable';
import { LimsNotFound } from '../components/LimsNotFound';

/** Search, sort, page and choose columns over one table; its state lives in the URL. */
function LimsTableView({ table }: { table: LimsTable }) {
  const {
    search,
    setSearchQuery,
    clearAllFilters,
    getOrderDirection,
    setOrderBy,
    pagination,
    setPage,
    setRowsPerPage,
    listParams,
  } = useLimsTableQueryParams();

  const activeFilterBadges = useMemo<FilterBadge[]>(
    () =>
      search
        ? [
            {
              id: 'search',
              type: 'search',
              label: 'Search',
              value: search,
              onRemove: () => setSearchQuery(''),
            },
          ]
        : [],
    [search, setSearchQuery]
  );

  return (
    <>
      <div className='mt-4 flex flex-wrap items-center gap-2 text-sm text-neutral-600 dark:text-[#9dabb9]'>
        <span>{table.description}.</span>
        <PillTag variant='neutral'>mart: {table.mart}</PillTag>
        <PillTag variant='neutral'>{table.columns.length} columns</PillTag>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearchQuery}
        searchPlaceholder='Search library, subject or sample IDs (comma-separate several)…'
        searchId={`lims-search-${table.id}`}
        activeFilterBadges={activeFilterBadges}
        onClearAll={clearAllFilters}
      />

      <LimsRowsTable
        table={table}
        params={listParams}
        page={pagination.page}
        rowsPerPage={pagination.rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={setRowsPerPage}
        getOrderDirection={getOrderDirection}
        setOrderBy={setOrderBy}
      />
    </>
  );
}

/** One page for every LIMS table except curation_lims, with a tab per table. */
export function LimsTablesPage() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const { data: summary } = useLimsSummary();
  const table = getLimsTable(tableId);

  const headerConfig = useMemo(
    () => ({
      mode: 'main' as const,
      title: 'LIMS tables',
      icon: <Table2 className='h-6 w-6' />,
    }),
    []
  );
  useAppShellHeader(headerConfig);

  const tabs = useMemo(() => {
    const counts = new Map(summary?.tables.map((entry) => [entry.id, entry.rowCount]));
    return OTHER_LIMS_TABLES.map((entry) => ({
      id: entry.id,
      label: entry.label,
      count: counts.get(entry.id),
    }));
  }, [summary]);

  // The curation team's table has its own page with richer filters.
  if (tableId === CURATION_TABLE_ID)
    return <Navigate to={limsTablePath(CURATION_TABLE_ID)} replace />;

  if (!table) {
    return (
      <div className='p-6'>
        <LimsNotFound
          title='Table not found'
          description={`There is no LIMS table called “${tableId ?? ''}”. Pick one from the LIMS tables page or the overview.`}
        />
      </div>
    );
  }

  return (
    <div className='p-6'>
      <div className='overflow-x-auto'>
        <Tabs tabs={tabs} activeTab={table.id} onTabChange={(id) => void navigate(`/lims/${id}`)} />
      </div>

      <LimsTableView key={table.id} table={table} />
    </div>
  );
}
