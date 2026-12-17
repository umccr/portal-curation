/**
 * Invented vocabulary for the mock LIMS data.
 *
 * SYNTHETIC ONLY. This is a clinical genomics organisation: nothing here may come from, or resemble
 * a copy of, real LIMS or warehouse rows. Projects, owners and assays are made-up names; the
 * workflow, phenotype, type, quality and source values are the generic categories the LIMS columns
 * hold, as used in the dbt model filters. Identifiers are generated in obviously synthetic shapes
 * (`L99NNNNN`, `SBJ9NNNN`, `MOCK-...`) by `generate.ts`.
 */

/** Invented owners. The research-group tables are mocked with one owner each (see GROUP_OWNERS). */
export const MOCK_OWNERS = ['MockCentre', 'MockLab', 'DemoGroup', 'ExampleUnit', 'MockPartner'];

export type MockProjectKind = 'research' | 'clinical' | 'ctdna' | 'atlas' | 'qc' | 'external';

export interface MockProject {
  id: string;
  owner: string;
  kind: MockProjectKind;
  /** Relative share of centre subjects (0 for projects with no centre subjects). */
  weight: number;
}

export const MOCK_PROJECTS: MockProject[] = [
  { id: 'MockCohortA', owner: 'MockLab', kind: 'research', weight: 22 },
  { id: 'DemoStudyB', owner: 'DemoGroup', kind: 'research', weight: 16 },
  { id: 'MockTrialC', owner: 'MockCentre', kind: 'clinical', weight: 26 },
  { id: 'DemoPanelD', owner: 'ExampleUnit', kind: 'ctdna', weight: 12 },
  { id: 'ExampleCohortE', owner: 'DemoGroup', kind: 'research', weight: 10 },
  { id: 'MockAtlasF', owner: 'ExampleUnit', kind: 'atlas', weight: 8 },
  { id: 'MockQcG', owner: 'MockCentre', kind: 'qc', weight: 6 },
  { id: 'MockPartnerH', owner: 'MockPartner', kind: 'external', weight: 0 },
];

/**
 * The owner standing in for each research group's table. The real `<group>_lims` models select the
 * group's own libraries by owner; the mock does the same with invented owners.
 */
export const GROUP_OWNERS = {
  dawson_lims: 'MockLab',
  grimmond_lims: 'DemoGroup',
  tothill_lims: 'ExampleUnit',
} as const;

/** Sequencing type and the invented assay used for it. */
export const MOCK_TYPE_ASSAYS: Record<string, string> = {
  WGS: 'MockWGS',
  WTS: 'MockWTS',
  ctDNA: 'DemoctDNA',
  ctTSO: 'DemoPanel-ct',
  'TSO-DNA': 'DemoPanel-DNA',
  'TSO-RNA': 'DemoPanel-RNA',
  '10X': 'Mock10X-GEX',
  MethylSeq: 'MockMethyl',
  exome: 'MockExome',
  other: 'MockOther',
};

export const MOCK_QUALITIES = [
  ['good', 70],
  ['borderline', 15],
  ['poor', 10],
  ['very-poor', 5],
] as const;

/** Accreditation manifest labels, as in the `accreditation_lims` model. */
export const ACCREDITATION_LABELS = ['clinical', 'control_germline', 'control_somatic', 'ptc'];

// ---------------------------------------------------------------------------
// The `curation_lims` model's WHERE clause, reproduced so the mock table is a true subset of `lims`.
// ---------------------------------------------------------------------------

export const CURATION_EXCLUDED_TYPES = new Set([
  '10X',
  'BiModal',
  'exome',
  'Exome',
  'MeDIP',
  'Metagenm',
  'MethylSeq',
]);
export const CURATION_EXCLUDED_ASSAYS = new Set(['BM-5L', 'BM-6L', 'CRISPR', 'MeDIP', 'Takara']);
export const CURATION_WORKFLOWS = new Set([
  'research',
  'clinical',
  'control',
  'manual',
  'germline only',
]);
