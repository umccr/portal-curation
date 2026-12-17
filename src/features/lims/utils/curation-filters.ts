import type { FilterFieldConfig } from '@/components/tables/AdvancedFilterBar';
import type { LimsUrlFilter } from '../hooks/useLimsTableQueryParams';

const toOptions = (values: readonly string[]) => values.map((value) => ({ label: value, value }));

/** The workflows `curation_lims` keeps (its model's `workflow in (...)` filter). */
export const CURATION_WORKFLOW_OPTIONS = [
  'clinical',
  'research',
  'control',
  'manual',
  'germline only',
];

/** Sequencing types left after the model drops 10X, exome, methylation and similar. */
export const CURATION_TYPE_OPTIONS = [
  'WGS',
  'WTS',
  'ctDNA',
  'ctTSO',
  'TSO-DNA',
  'TSO-RNA',
  'other',
];

export const PHENOTYPE_OPTIONS = ['normal', 'tumor', 'negative-control'];

export const QUALITY_OPTIONS = ['good', 'borderline', 'poor', 'very-poor'];

/** URL query params of the Curation LIMS page's filters and the API filters they map to. */
export const CURATION_URL_FILTERS: readonly LimsUrlFilter[] = [
  { param: 'workflow', apiFilter: 'workflow' },
  { param: 'type', apiFilter: 'type' },
  { param: 'assay', apiFilter: 'assay' },
  { param: 'phenotype', apiFilter: 'phenotype' },
  { param: 'quality', apiFilter: 'quality' },
  { param: 'projectId', apiFilter: 'project_id' },
  { param: 'runDateFrom', apiFilter: 'sequencing_run_date[gte]' },
  { param: 'runDateTo', apiFilter: 'sequencing_run_date[lte]' },
];

export const CURATION_FILTER_FIELDS: FilterFieldConfig[] = [
  {
    type: 'multi-select',
    key: 'workflow',
    label: 'Workflow',
    options: toOptions(CURATION_WORKFLOW_OPTIONS),
  },
  { type: 'multi-select', key: 'type', label: 'Type', options: toOptions(CURATION_TYPE_OPTIONS) },
  { key: 'assay', label: 'Assay', placeholder: 'All assays' },
  {
    type: 'multi-select',
    key: 'phenotype',
    label: 'Phenotype',
    options: toOptions(PHENOTYPE_OPTIONS),
  },
  {
    type: 'multi-select',
    key: 'quality',
    label: 'Quality',
    options: toOptions(QUALITY_OPTIONS),
  },
  { key: 'projectId', label: 'Project ID', placeholder: 'All projects' },
  { type: 'date', key: 'runDateFrom', label: 'Run date from' },
  { type: 'date', key: 'runDateTo', label: 'Run date to' },
];
