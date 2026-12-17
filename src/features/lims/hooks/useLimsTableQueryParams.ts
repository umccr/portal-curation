import { useCallback, useMemo } from 'react';
import { useQueryParams } from '@/hooks/useQueryParams';
import { PARAM_ORDER_BY, PARAM_SEARCH } from '@/utils/constants';
import {
  toFilterDisplayValue,
  toFilterQueryValue,
  toSearchDisplayValue,
  toSearchQueryValue,
} from '@/utils/queryParams';
import type { LimsFilters, ListLimsRowsParams } from '../api';

/** A filter's URL query param and the API filter it maps to. */
export interface LimsUrlFilter {
  /** Query param in the page URL, e.g. `projectId`. */
  param: string;
  /** API filter name, e.g. `project_id` or `sequencing_run_date[gte]`. */
  apiFilter: string;
}

const NO_FILTERS: readonly LimsUrlFilter[] = [];

/**
 * A LIMS table page's state, held in the URL: search, filters, ordering and pagination. Reloading or
 * sharing the URL restores the same view. `filters` must be a stable (module-level) array.
 */
export function useLimsTableQueryParams(filters: readonly LimsUrlFilter[] = NO_FILTERS) {
  const {
    params,
    setParams,
    pagination,
    orderBy,
    setPage,
    setRowsPerPage,
    setOrderBy,
    getOrderDirection,
  } = useQueryParams();

  const search = useMemo(() => toSearchDisplayValue(params[PARAM_SEARCH]), [params]);

  const setSearchQuery = useCallback(
    (value: string) => setParams({ [PARAM_SEARCH]: toSearchQueryValue(value) }),
    [setParams]
  );

  /** Filter values for display in the filter bar; several values are comma-joined. */
  const filterValues = useMemo<Record<string, string>>(
    () =>
      Object.fromEntries(
        filters.map(({ param }) => [param, toFilterDisplayValue(params[param])] as const)
      ),
    [filters, params]
  );

  const setFilterValues = useCallback(
    (values: Record<string, string | string[]>) => {
      setParams(
        Object.fromEntries(
          filters.map(({ param }) => [param, toFilterQueryValue(values[param])] as const)
        )
      );
    },
    [filters, setParams]
  );

  /** Clear search, ordering and every filter (the filter bar's "Clear all"). */
  const clearAllFilters = useCallback(() => {
    setParams({
      [PARAM_SEARCH]: undefined,
      [PARAM_ORDER_BY]: undefined,
      ...Object.fromEntries(filters.map(({ param }) => [param, undefined])),
    });
  }, [filters, setParams]);

  /** The API request for the current URL state. */
  const listParams = useMemo<ListLimsRowsParams>(() => {
    const apiFilters: LimsFilters = {};
    for (const { param, apiFilter } of filters) {
      const value = filterValues[param];
      if (value) apiFilters[apiFilter] = value.split(',').filter(Boolean);
    }
    return {
      page: pagination.page,
      rowsPerPage: pagination.rowsPerPage,
      search: search || undefined,
      ordering: orderBy || undefined,
      filters: apiFilters,
    };
  }, [filters, filterValues, pagination.page, pagination.rowsPerPage, search, orderBy]);

  return {
    search,
    setSearchQuery,
    filterValues,
    setFilterValues,
    clearAllFilters,
    orderBy,
    setOrderBy,
    getOrderDirection,
    pagination,
    setPage,
    setRowsPerPage,
    listParams,
  };
}
