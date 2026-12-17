// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { CURATION_URL_FILTERS } from '../../utils/curation-filters';
import { useLimsTableQueryParams } from '../useLimsTableQueryParams';

function renderAt(url: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  return renderHook(() => useLimsTableQueryParams(CURATION_URL_FILTERS), { wrapper });
}

describe('useLimsTableQueryParams', () => {
  it('maps the URL to an API request', () => {
    const { result } = renderAt(
      '/curation-lims?search=L9900001&workflow=clinical&workflow=research&projectId=MockCohortA' +
        '&runDateFrom=2026-01-01&runDateTo=2026-06-30&ordering=-load_datetime&page=3&rowsPerPage=20'
    );

    expect(result.current.listParams).toEqual({
      page: 3,
      rowsPerPage: 20,
      search: 'L9900001',
      ordering: '-load_datetime',
      filters: {
        workflow: ['clinical', 'research'],
        project_id: ['MockCohortA'],
        'sequencing_run_date[gte]': ['2026-01-01'],
        'sequencing_run_date[lte]': ['2026-06-30'],
      },
    });
    expect(result.current.filterValues.workflow).toBe('clinical,research');
    expect(result.current.getOrderDirection('load_datetime')).toBe('desc');
  });

  it('defaults to the first page of ten with no search, filters or ordering', () => {
    const { result } = renderAt('/curation-lims');

    expect(result.current.listParams).toEqual({
      page: 1,
      rowsPerPage: 10,
      search: undefined,
      ordering: undefined,
      filters: {},
    });
  });

  it('resets to the first page when the filters change', () => {
    const { result } = renderAt('/curation-lims?page=4&type=WGS');

    act(() => result.current.setFilterValues({ type: 'WGS,WTS', quality: 'good' }));

    expect(result.current.listParams.page).toBe(1);
    expect(result.current.listParams.filters).toEqual({ type: ['WGS', 'WTS'], quality: ['good'] });
  });

  it('clears search, ordering and filters together', () => {
    const { result } = renderAt('/curation-lims?search=SBJ9&ordering=library_id&assay=MockWGS');

    act(() => result.current.clearAllFilters());

    expect(result.current.search).toBe('');
    expect(result.current.listParams.ordering).toBeUndefined();
    expect(result.current.listParams.filters).toEqual({});
  });
});
