import { useMemo } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { AdvancedFilterBar } from '@/components/tables/AdvancedFilterBar';
import { useAppShellHeader } from '@/context/app-shell-context';
import { CURATION_TABLE } from '../data/tables';
import { useLimsTableQueryParams } from '../hooks/useLimsTableQueryParams';
import { LimsRowsTable } from '../components/LimsRowsTable';
import { CURATION_FILTER_FIELDS, CURATION_URL_FILTERS } from '../utils/curation-filters';
import { buildActiveFilterBadges } from '../utils/filter-badges';

export function CurationLimsPage() {
  const {
    search,
    setSearchQuery,
    filterValues,
    setFilterValues,
    clearAllFilters,
    getOrderDirection,
    setOrderBy,
    pagination,
    setPage,
    setRowsPerPage,
    listParams,
  } = useLimsTableQueryParams(CURATION_URL_FILTERS);

  const headerConfig = useMemo(
    () => ({
      mode: 'main' as const,
      title: CURATION_TABLE.label,
      icon: <ClipboardCheck className='h-6 w-6' />,
    }),
    []
  );
  useAppShellHeader(headerConfig);

  const activeFilterBadges = useMemo(
    () =>
      buildActiveFilterBadges({
        filterFields: CURATION_FILTER_FIELDS,
        search,
        setSearchQuery,
        filterValues,
        setFilterValues,
      }),
    [search, setSearchQuery, filterValues, setFilterValues]
  );

  return (
    <div className='p-6'>
      <p className='text-sm text-neutral-600 dark:text-[#9dabb9]'>
        {CURATION_TABLE.description}. <span className='font-mono text-xs'>{CURATION_TABLE.id}</span>{' '}
        keeps sequenced libraries from the research, clinical, control, manual and germline-only
        workflows, without 10X, exome and methylation assays.
      </p>

      <AdvancedFilterBar
        searchValue={search}
        onSearchChange={setSearchQuery}
        searchPlaceholder='Search library, subject or sample IDs (comma-separate several)…'
        filterFields={CURATION_FILTER_FIELDS}
        filterValues={filterValues}
        onFiltersChange={setFilterValues}
        activeFilterBadges={activeFilterBadges}
        onClearAll={clearAllFilters}
        columns={4}
      />

      <LimsRowsTable
        table={CURATION_TABLE}
        params={listParams}
        page={pagination.page}
        rowsPerPage={pagination.rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={setRowsPerPage}
        getOrderDirection={getOrderDirection}
        setOrderBy={setOrderBy}
      />
    </div>
  );
}
