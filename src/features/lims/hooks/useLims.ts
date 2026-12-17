import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getLibrary,
  getLimsSummary,
  listLimsRows,
  type ListLimsRowsParams,
} from '@/features/lims/api';

export const limsQueryKeys = {
  all: ['lims'] as const,
  rows: (tableId: string, params: ListLimsRowsParams) =>
    [...limsQueryKeys.all, 'rows', tableId, params] as const,
  library: (libraryId: string) => [...limsQueryKeys.all, 'library', libraryId] as const,
  summary: () => [...limsQueryKeys.all, 'summary'] as const,
};

/** One page of a LIMS table. Keeps the previous page on screen while the next one loads. */
export function useLimsRows(
  tableId: string,
  params: ListLimsRowsParams,
  options: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: limsQueryKeys.rows(tableId, params),
    queryFn: () => listLimsRows(tableId, params),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

/** A library's rows across every LIMS table (`null` data when no table has it). */
export function useLibrary(libraryId: string) {
  return useQuery({
    queryKey: limsQueryKeys.library(libraryId),
    queryFn: () => getLibrary(libraryId),
  });
}

export function useLimsSummary() {
  return useQuery({
    queryKey: limsQueryKeys.summary(),
    queryFn: () => getLimsSummary(),
  });
}
