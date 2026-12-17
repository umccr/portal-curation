import type { FilterBadge, FilterFieldConfig } from '@/components/tables/AdvancedFilterBar';

function isRangeField(
  field: FilterFieldConfig
): field is Extract<FilterFieldConfig, { type: 'range' }> {
  return field.type === 'range';
}

export interface BuildFilterBadgesParams {
  filterFields: FilterFieldConfig[];
  search: string;
  setSearchQuery: (value: string) => void;
  filterValues: Record<string, string>;
  setFilterValues: (values: Record<string, string>) => void;
}

/**
 * Active filter badges for AdvancedFilterBar from search + filter state.
 * Badge type drives PillTag variant: search → neutral, range/filter → blue.
 */
export function buildActiveFilterBadges({
  filterFields,
  search,
  setSearchQuery,
  filterValues,
  setFilterValues,
}: BuildFilterBadgesParams): FilterBadge[] {
  const badges: FilterBadge[] = [];

  if (search) {
    badges.push({
      id: 'search',
      type: 'search',
      label: 'Search',
      value: search,
      onRemove: () => setSearchQuery(''),
    });
  }

  for (const field of filterFields) {
    if (isRangeField(field)) {
      const min = filterValues[field.minKey] ?? '';
      const max = filterValues[field.maxKey] ?? '';
      if (!min && !max) continue;

      badges.push({
        id: `range-${field.minKey}-${field.maxKey}`,
        type: 'range',
        label: field.formatBadge
          ? field.formatBadge(min, max)
          : `${field.label}: ${min || '0'} – ${max || '∞'}`,
        value: '',
        onRemove: () =>
          setFilterValues({ ...filterValues, [field.minKey]: '', [field.maxKey]: '' }),
      });
      continue;
    }

    const value = filterValues[field.key] ?? '';
    if (!value) continue;

    badges.push({
      id: `filter-${field.key}`,
      type: 'filter',
      label: field.label,
      value: value.split(',').join(', '),
      onRemove: () => setFilterValues({ ...filterValues, [field.key]: '' }),
    });
  }

  return badges;
}
