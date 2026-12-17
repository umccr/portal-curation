/**
 * Deterministic generator for the mock LIMS tables.
 *
 * SYNTHETIC ONLY: every row is made up here from a seeded PRNG and the invented vocabulary in
 * `vocabulary.ts`. Nothing is read from, or copied out of, the warehouse. Identifiers come in
 * shapes that cannot be mistaken for real ones:
 *
 * | Column               | Shape                                                        |
 * | -------------------- | ------------------------------------------------------------ |
 * | library_id           | `L99NNNNN`                                                   |
 * | internal_subject_id  | `SBJ9NNNN`                                                   |
 * | external_subject_id  | `MOCK-EXT-NNNN`                                              |
 * | sample_id            | `MOCK-SNNNNN`                                                |
 * | external_sample_id   | `MOCK-ESNNNNN`                                               |
 * | experiment_id        | `MOCK-EXP-NNN`                                               |
 * | sequencing_run_id    | `YYMMDD_MOCK01_NNNN_AMOCKFLOWX` (`MOCK02` for external runs) |
 *
 * The tables relate the way the dbt models do: `lims` holds every centre library-run, and
 * `curation_lims`, `accreditation_lims` and the research-group tables are subsets of it, while
 * `external_lims` holds a separate set of externally sequenced libraries. The same seed and `now`
 * always give the same data; `now` only shifts the dates, so the demo always has recent loads.
 */
import { LIMS_TABLE_IDS, type LimsRow, type LimsTableId } from '../tables';
import { Rng } from './prng';
import {
  ACCREDITATION_LABELS,
  CURATION_EXCLUDED_ASSAYS,
  CURATION_EXCLUDED_TYPES,
  CURATION_WORKFLOWS,
  GROUP_OWNERS,
  MOCK_PROJECTS,
  MOCK_QUALITIES,
  MOCK_TYPE_ASSAYS,
  type MockProject,
} from './vocabulary';

export const MOCK_SEED = 20261218;

const DAY_MS = 86_400_000;
/** How far back the mock sequencing runs go. */
const MAX_RUN_AGE_DAYS = 300;
const DEFAULT_CENTRE_SUBJECTS = 210;
const DEFAULT_EXTERNAL_SUBJECTS = 15;

export interface MockLimsOptions {
  seed?: number;
  /** The dataset's "now": runs fall in the ~300 days before it. Defaults to the current time. */
  now?: Date;
  centreSubjects?: number;
  externalSubjects?: number;
}

export interface MockLimsData {
  /** The `now` the data was generated against, as an ISO datetime. */
  now: string;
  tables: Record<LimsTableId, LimsRow[]>;
}

interface Run {
  id: string;
  date: string;
  dateMs: number;
  experimentId: string;
}

interface LibrarySpec {
  order: number;
  run: Run;
  topupRun: Run | null;
  internalSubjectId: string | null;
  externalSubjectId: string | null;
  project: MockProject;
  workflow: string;
  phenotype: string;
  type: string;
  quality: string | null;
  source: string | null;
  truseqIndex: string | null;
}

interface LibraryPlan {
  phenotype: string;
  type: string;
  workflow: string;
  source: string;
}

const pad = (value: number, width: number) => String(value).padStart(width, '0');

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const isoDateTime = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

function yymmdd(ms: number): string {
  const date = new Date(ms);
  return `${pad(date.getUTCFullYear() % 100, 2)}${pad(date.getUTCMonth() + 1, 2)}${pad(date.getUTCDate(), 2)}`;
}

function startOfUtcDay(ms: number): number {
  return Math.floor(ms / DAY_MS) * DAY_MS;
}

function byRunDateThenLibraryDesc(a: LimsRow, b: LimsRow): number {
  const dateOrder = (b.sequencing_run_date ?? '').localeCompare(a.sequencing_run_date ?? '');
  return dateOrder !== 0 ? dateOrder : (b.library_id ?? '').localeCompare(a.library_id ?? '');
}

class MockLimsGenerator {
  private readonly rng: Rng;
  private readonly nowMs: number;
  private readonly todayMs: number;
  private experimentCount = 0;
  private specOrder = 0;

  constructor(seed: number, now: Date) {
    this.rng = new Rng(seed);
    this.nowMs = now.getTime();
    this.todayMs = startOfUtcDay(this.nowMs);
  }

  /** Runs every `minGapDays`–`maxGapDays` days back to MAX_RUN_AGE_DAYS, oldest first. */
  private buildRuns(instrument: string, minGapDays: number, maxGapDays: number): Run[] {
    const offsets: number[] = [];
    for (
      let offset = this.rng.int(1, 3);
      offset <= MAX_RUN_AGE_DAYS;
      offset += this.rng.int(minGapDays, maxGapDays)
    ) {
      offsets.push(offset);
    }

    return offsets.reverse().map((offset, index) => {
      const dateMs = this.todayMs - offset * DAY_MS;
      this.experimentCount += 1;
      return {
        id: `${yymmdd(dateMs)}_${instrument}_${pad(index + 1, 4)}_AMOCKFLOWX`,
        date: isoDate(dateMs),
        dateMs,
        experimentId: `MOCK-EXP-${pad(this.experimentCount, 3)}`,
      };
    });
  }

  private quality(): string {
    return this.rng.weighted(MOCK_QUALITIES);
  }

  private truseqIndex(): string {
    return `MOCKIDX-${this.rng.pick(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])}${pad(this.rng.int(1, 12), 2)}`;
  }

  private tumourSource(): string {
    return this.rng.weighted([
      ['tissue', 3],
      ['FFPE', 2],
    ]);
  }

  /** The libraries one subject gets, by the kind of project it belongs to. */
  private planFor(project: MockProject): LibraryPlan[] {
    const rng = this.rng;
    const researchWorkflow = () => (rng.chance(0.06) ? 'manual' : 'research');

    switch (project.kind) {
      case 'clinical': {
        const plans: LibraryPlan[] = [
          { phenotype: 'normal', type: 'WGS', workflow: 'clinical', source: 'blood' },
          { phenotype: 'tumor', type: 'WGS', workflow: 'clinical', source: this.tumourSource() },
        ];
        if (rng.chance(0.35)) {
          plans.push({ phenotype: 'tumor', type: 'WTS', workflow: 'clinical', source: 'tissue' });
        }
        return plans;
      }
      case 'ctdna': {
        const type = rng.weighted([
          ['ctDNA', 4],
          ['ctTSO', 3],
          ['TSO-DNA', 2],
          ['TSO-RNA', 1],
        ] as const);
        const plasma = type === 'ctDNA' || type === 'ctTSO';
        const count = rng.int(1, 2);
        return Array.from({ length: count }, () => ({
          phenotype: 'tumor',
          type,
          workflow: researchWorkflow(),
          source: plasma ? 'plasma' : this.tumourSource(),
        }));
      }
      case 'atlas': {
        const count = rng.int(1, 3);
        return Array.from({ length: count }, () => ({
          phenotype: rng.chance(0.7) ? 'tumor' : 'normal',
          type: rng.weighted([
            ['10X', 3],
            ['MethylSeq', 2],
            ['exome', 1],
            ['WGS', 2],
            ['other', 1],
          ] as const),
          workflow: 'research',
          source: 'tissue',
        }));
      }
      case 'qc':
        return [
          {
            phenotype: rng.chance(0.5) ? 'tumor' : 'normal',
            type: 'WGS',
            workflow: rng.chance(0.8) ? 'qc' : 'bcl',
            source: 'tissue',
          },
        ];
      default: {
        // research
        if (rng.chance(0.1)) {
          return [{ phenotype: 'normal', type: 'WGS', workflow: 'germline only', source: 'blood' }];
        }
        const workflow = researchWorkflow();
        const plans: LibraryPlan[] = [
          { phenotype: 'normal', type: 'WGS', workflow, source: 'blood' },
          { phenotype: 'tumor', type: 'WGS', workflow, source: this.tumourSource() },
        ];
        if (rng.chance(0.4)) {
          plans.push({ phenotype: 'tumor', type: 'WTS', workflow, source: 'tissue' });
        }
        return plans;
      }
    }
  }

  private centreSpecs(runs: Run[], subjectCount: number): LibrarySpec[] {
    const rng = this.rng;
    const projects = MOCK_PROJECTS.filter((project) => project.weight > 0).map(
      (project) => [project, project.weight] as const
    );
    const qcProject = MOCK_PROJECTS.find((project) => project.kind === 'qc') ?? MOCK_PROJECTS[0];
    const specs: LibrarySpec[] = [];

    for (let subject = 1; subject <= subjectCount; subject += 1) {
      const project = rng.weighted(projects);
      const baseRun = rng.int(0, runs.length - 1);

      for (const plan of this.planFor(project)) {
        const runIndex = Math.min(runs.length - 1, baseRun + rng.int(0, 2));
        const topupIndex = runIndex + rng.int(1, 6);
        specs.push({
          order: this.specOrder++,
          run: runs[runIndex],
          topupRun: rng.chance(0.1) && topupIndex < runs.length ? runs[topupIndex] : null,
          internalSubjectId: `SBJ9${pad(subject, 4)}`,
          externalSubjectId: `MOCK-EXT-${pad(subject, 4)}`,
          project,
          workflow: plan.workflow,
          phenotype: plan.phenotype,
          type: plan.type,
          quality: this.quality(),
          source: plan.source,
          truseqIndex: this.truseqIndex(),
        });
      }
    }

    // A negative control on roughly every fifth run, with no subject.
    runs.forEach((run, index) => {
      if (index % 5 !== 2) return;
      specs.push({
        order: this.specOrder++,
        run,
        topupRun: null,
        internalSubjectId: null,
        externalSubjectId: null,
        project: qcProject,
        workflow: 'control',
        phenotype: 'negative-control',
        type: 'WGS',
        quality: 'good',
        source: 'water',
        truseqIndex: this.truseqIndex(),
      });
    });

    return specs;
  }

  private externalSpecs(runs: Run[], firstSubject: number, subjectCount: number): LibrarySpec[] {
    const rng = this.rng;
    const project =
      MOCK_PROJECTS.find((candidate) => candidate.kind === 'external') ?? MOCK_PROJECTS[0];
    const specs: LibrarySpec[] = [];

    for (let offset = 0; offset < subjectCount; offset += 1) {
      const subject = firstSubject + offset;
      const run = rng.pick(runs);
      for (const phenotype of ['normal', 'tumor']) {
        specs.push({
          order: this.specOrder++,
          run,
          topupRun: null,
          internalSubjectId: `SBJ9${pad(subject, 4)}`,
          externalSubjectId: `MOCK-EXT-${pad(subject, 4)}`,
          project,
          workflow: 'research',
          phenotype,
          type: 'WGS',
          // Externally sequenced libraries carry fewer lab details.
          quality: rng.chance(0.5) ? this.quality() : null,
          source: null,
          truseqIndex: null,
        });
      }
    }

    return specs;
  }

  /**
   * When a library-run row reached the warehouse: one to three days after the run. A run too recent
   * for that is loaded at some point between the run and `now` instead. The generator draws the
   * same values either way, so `now` changes the dates and nothing else.
   */
  private loadMs(run: Run): number {
    const delayMs = this.rng.int(1, 3) * DAY_MS + this.rng.int(0, 86_399) * 1000;
    const fraction = this.rng.float();
    const latestMs = this.nowMs - 60_000;
    const loadMs = run.dateMs + delayMs;
    if (loadMs <= latestMs) return loadMs;
    return Math.round((run.dateMs + fraction * (latestMs - run.dateMs)) / 1000) * 1000;
  }

  generate(centreSubjects: number, externalSubjects: number): MockLimsData {
    const centreRuns = this.buildRuns('MOCK01', 2, 5);
    const externalRuns = this.buildRuns('MOCK02', 30, 50);

    const centre = this.centreSpecs(centreRuns, centreSubjects);
    const external = this.externalSpecs(externalRuns, centreSubjects + 1, externalSubjects);

    // Number libraries in the order they were first sequenced, so library IDs rise with run date.
    const numbered = [...centre, ...external]
      .sort((a, b) => a.run.dateMs - b.run.dateMs || a.order - b.order)
      .map((spec, index) => ({ spec, number: index + 1 }));

    const rowsFor = ({ spec, number }: { spec: LibrarySpec; number: number }): LimsRow[] => {
      const libraryId = `L99${pad(number, 5)}`;
      const row = (run: Run, alias: string | null): LimsRow => ({
        sequencing_run_id: run.id,
        sequencing_run_date: run.date,
        library_id: libraryId,
        alias_library_id: alias,
        internal_subject_id: spec.internalSubjectId,
        external_subject_id: spec.externalSubjectId,
        sample_id: `MOCK-S${pad(number, 5)}`,
        external_sample_id: `MOCK-ES${pad(number, 5)}`,
        experiment_id: run.experimentId,
        project_id: spec.project.id,
        owner_id: spec.project.owner,
        workflow: spec.workflow,
        phenotype: spec.phenotype,
        type: spec.type,
        assay: MOCK_TYPE_ASSAYS[spec.type] ?? 'MockOther',
        quality: spec.quality,
        source: spec.source,
        truseq_index: spec.truseqIndex,
        load_datetime: isoDateTime(this.loadMs(run)),
      });

      const rows = [row(spec.run, null)];
      if (spec.topupRun) rows.push(row(spec.topupRun, `${libraryId}_topup`));
      return rows;
    };

    const externalSet = new Set(external);
    const lims = numbered
      .filter(({ spec }) => !externalSet.has(spec))
      .flatMap(rowsFor)
      .sort(byRunDateThenLibraryDesc);
    const externalLims = numbered
      .filter(({ spec }) => externalSet.has(spec))
      .flatMap(rowsFor)
      .sort(byRunDateThenLibraryDesc);

    const tables: Record<LimsTableId, LimsRow[]> = {
      curation_lims: lims.filter(isCurationRow),
      lims,
      accreditation_lims: this.accreditationRows(lims),
      dawson_lims: lims.filter((row) => row.owner_id === GROUP_OWNERS.dawson_lims),
      grimmond_lims: lims.filter((row) => row.owner_id === GROUP_OWNERS.grimmond_lims),
      tothill_lims: lims.filter((row) => row.owner_id === GROUP_OWNERS.tothill_lims),
      external_lims: externalLims,
    };

    // Guard against the registry and the generator drifting apart.
    for (const id of LIMS_TABLE_IDS) {
      if (!tables[id]) throw new Error(`Mock LIMS generator has no rows for table ${id}`);
    }

    return { now: new Date(this.nowMs).toISOString(), tables };
  }

  /** A few library-runs per accreditation manifest list, labelled as the model does. */
  private accreditationRows(lims: LimsRow[]): LimsRow[] {
    const used = new Set<LimsRow>();
    const pick = (label: string, candidates: LimsRow[], count: number): LimsRow[] =>
      this.rng
        .sample(
          candidates.filter((row) => !used.has(row)),
          count
        )
        .map((row) => {
          used.add(row);
          return { label, ...row };
        });

    const [clinical, controlGermline, controlSomatic, ptc] = ACCREDITATION_LABELS;
    return [
      ...pick(
        clinical,
        lims.filter((row) => row.workflow === 'clinical'),
        14
      ),
      ...pick(
        controlGermline,
        lims.filter((row) => row.workflow === 'research' && row.phenotype === 'normal'),
        8
      ),
      ...pick(
        controlSomatic,
        lims.filter(
          (row) => row.workflow === 'research' && row.phenotype === 'tumor' && row.type === 'WGS'
        ),
        8
      ),
      ...pick(
        ptc,
        lims.filter((row) => row.workflow === 'clinical' && row.phenotype === 'tumor'),
        5
      ),
    ].sort(byRunDateThenLibraryDesc);
  }
}

/** The `curation_lims` model's filter over `lims`. */
export function isCurationRow(row: LimsRow): boolean {
  const { sequencing_run_id: runId, type, assay, workflow } = row;
  return (
    runId !== null &&
    type !== null &&
    !CURATION_EXCLUDED_TYPES.has(type) &&
    assay !== null &&
    !assay.includes('10X') &&
    !CURATION_EXCLUDED_ASSAYS.has(assay) &&
    workflow !== null &&
    CURATION_WORKFLOWS.has(workflow)
  );
}

export function generateMockLims(options: MockLimsOptions = {}): MockLimsData {
  const {
    seed = MOCK_SEED,
    now = new Date(),
    centreSubjects = DEFAULT_CENTRE_SUBJECTS,
    externalSubjects = DEFAULT_EXTERNAL_SUBJECTS,
  } = options;
  return new MockLimsGenerator(seed, now).generate(centreSubjects, externalSubjects);
}
