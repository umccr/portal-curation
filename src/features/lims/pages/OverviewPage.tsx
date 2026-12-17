import { useMemo } from 'react';
import { Link } from 'react-router';
import { CalendarClock, History, LayoutDashboard } from 'lucide-react';
import { SimpleTable, type SimpleTableColumn } from '@/components/tables/SimpleTable';
import { useAppShellHeader } from '@/context/app-shell-context';
import { formatDetailDate, formatTableDate } from '@/utils/timeFormat';
import { LIMS_TABLES, type LimsRow } from '../data/tables';
import { useLimsSummary } from '../hooks/useLims';
import { LimsTableTile } from '../components/LimsTableTile';
import { StatTile } from '../components/StatTile';

const text = (value: string | null) => value ?? '—';

const RECENT_LOAD_COLUMNS: SimpleTableColumn<LimsRow>[] = [
  {
    key: 'load_datetime',
    header: 'Loaded',
    render: (row) => (row.load_datetime ? formatTableDate(row.load_datetime) : '—'),
  },
  {
    key: 'library_id',
    header: 'Library ID',
    render: (row) =>
      row.library_id ? (
        <Link
          to={`/libraries/${encodeURIComponent(row.library_id)}`}
          className='font-mono text-xs font-medium text-blue-600 hover:underline dark:text-[#137fec]'
        >
          {row.library_id}
        </Link>
      ) : (
        '—'
      ),
  },
  {
    key: 'sequencing_run_id',
    header: 'Sequencing run ID',
    render: (row) => <span className='font-mono text-xs'>{text(row.sequencing_run_id)}</span>,
  },
  { key: 'project_id', header: 'Project ID', render: (row) => text(row.project_id) },
  { key: 'type', header: 'Type', render: (row) => text(row.type) },
  { key: 'workflow', header: 'Workflow', render: (row) => text(row.workflow) },
  { key: 'phenotype', header: 'Phenotype', render: (row) => text(row.phenotype) },
];

export function OverviewPage() {
  const { data: summary, isLoading } = useLimsSummary();

  const headerConfig = useMemo(
    () => ({
      mode: 'main' as const,
      title: 'Overview',
      icon: <LayoutDashboard className='h-6 w-6' />,
    }),
    []
  );
  useAppShellHeader(headerConfig);

  const summaries = useMemo(
    () => new Map(summary?.tables.map((table) => [table.id, table])),
    [summary]
  );

  return (
    <div className='space-y-8 p-6'>
      <p className='max-w-3xl text-sm text-neutral-600 dark:text-[#9dabb9]'>
        The warehouse LIMS tables the curation team works from: the team&apos;s own{' '}
        <span className='font-mono text-xs'>curation_lims</span>, the centre-wide tables and the
        research-group and external marts.
        {summary && <> Counts as of {formatDetailDate(summary.asOf)}.</>}
      </p>

      <section aria-labelledby='activity-heading'>
        <h2
          id='activity-heading'
          className='mb-3 text-sm font-semibold tracking-wide text-neutral-900 uppercase dark:text-slate-200'
        >
          Load activity
        </h2>
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          <StatTile
            label='Libraries loaded · last 7 days'
            value={summary?.librariesLoadedLast7Days}
            isLoading={isLoading}
            icon={<CalendarClock className='h-4 w-4' />}
            hint='Distinct libraries with a row loaded, across all tables'
          />
          <StatTile
            label='Libraries loaded · last 30 days'
            value={summary?.librariesLoadedLast30Days}
            isLoading={isLoading}
            icon={<History className='h-4 w-4' />}
            hint='Distinct libraries with a row loaded, across all tables'
          />
        </div>
      </section>

      <section aria-labelledby='tables-heading'>
        <h2
          id='tables-heading'
          className='mb-3 text-sm font-semibold tracking-wide text-neutral-900 uppercase dark:text-slate-200'
        >
          LIMS tables
        </h2>
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {LIMS_TABLES.map((table) => (
            <LimsTableTile key={table.id} table={table} summary={summaries.get(table.id)} />
          ))}
        </div>
      </section>

      <SimpleTable
        title='Recent loads'
        data={summary?.recentLoads ?? []}
        columns={RECENT_LOAD_COLUMNS}
        rowKey={(row) => `${row.library_id}-${row.sequencing_run_id}`}
        isLoading={isLoading}
        loadingRows={5}
        emptyMessage='No loads yet.'
      />
    </div>
  );
}
