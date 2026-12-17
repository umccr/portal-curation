import { useMemo, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { SimpleTable } from '@/components/tables/SimpleTable';
import { Card, CardContent } from '@/components/ui/Card';
import { PillTag } from '@/components/ui/PillTag';
import { SpinnerWithText } from '@/components/ui/Spinner';
import { useAppShellHeader } from '@/context/app-shell-context';
import { formatDetailDate } from '@/utils/timeFormat';
import { getLimsTable, limsTablePath, LIMS_COLUMNS, type LimsColumn } from '../data/tables';
import type { LibraryDetail } from '../api';
import { useLibrary } from '../hooks/useLims';
import { LimsNotFound } from '../components/LimsNotFound';
import { buildSimpleLimsColumns, renderLimsCell } from '../utils/columns';

/** The facts shown at the top, from the library's latest row. */
const FACT_KEYS = [
  'internal_subject_id',
  'external_subject_id',
  'sample_id',
  'external_sample_id',
  'project_id',
  'owner_id',
  'workflow',
  'phenotype',
  'type',
  'assay',
  'quality',
  'source',
];

const FACT_COLUMNS = FACT_KEYS.map((key) =>
  LIMS_COLUMNS.find((column) => column.key === key)
).filter((column): column is LimsColumn => column !== undefined);

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='min-w-0'>
      <dt className='text-caption font-semibold tracking-wider text-neutral-500 uppercase dark:text-[#9dabb9]'>
        {label}
      </dt>
      <dd className='mt-1 truncate text-sm text-neutral-900 dark:text-slate-100'>{children}</dd>
    </div>
  );
}

function LibraryFacts({ library }: { library: LibraryDetail }) {
  const { latest } = library;
  return (
    <Card className='gap-0 border-neutral-200 bg-white dark:border-[#2d3540] dark:bg-[#111418]'>
      <CardContent className='p-5'>
        <div className='mb-4 flex flex-wrap items-center gap-3'>
          <h2 className='font-mono text-xl font-bold text-neutral-900 dark:text-white'>
            {library.libraryId}
          </h2>
          <PillTag variant='blue'>
            in {library.tables.length} {library.tables.length === 1 ? 'table' : 'tables'}
          </PillTag>
        </div>

        <dl className='grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6'>
          {FACT_COLUMNS.map((column) => (
            <Fact key={column.key} label={column.label}>
              {renderLimsCell(column, latest[column.key] ?? null)}
            </Fact>
          ))}
          <Fact label='Latest load'>
            {latest.load_datetime ? formatDetailDate(latest.load_datetime) : '—'}
          </Fact>
          <Fact label={`Sequencing runs (${library.sequencingRunIds.length})`}>
            <span className='font-mono text-xs'>{library.sequencingRunIds.join(', ') || '—'}</span>
          </Fact>
        </dl>
      </CardContent>
    </Card>
  );
}

export function LibraryDetailPage() {
  const { libraryId = '' } = useParams();
  const { data: library, isLoading } = useLibrary(libraryId);

  const headerConfig = useMemo(
    () => ({
      mode: 'detail' as const,
      breadcrumbs: [{ label: 'Overview', href: '/' }, { label: libraryId }],
    }),
    [libraryId]
  );
  useAppShellHeader(headerConfig);

  if (isLoading) {
    return <SpinnerWithText className='min-h-80' text='Loading library…' />;
  }

  if (!library) {
    return (
      <div className='p-6'>
        <LimsNotFound
          title='Library not found'
          description={`No LIMS table has a row for library “${libraryId}”.`}
        />
      </div>
    );
  }

  return (
    <div className='space-y-8 p-6'>
      <LibraryFacts library={library} />

      {library.tables.map(({ tableId, rows }) => {
        const table = getLimsTable(tableId);
        if (!table) return null;
        // The library ID is the page's subject; every other column stays.
        const columns = buildSimpleLimsColumns(
          table.columns.filter((column) => column.key !== 'library_id')
        );
        return (
          <section key={tableId} aria-label={table.label}>
            <div className='mb-3 flex items-baseline justify-between gap-3'>
              <h3 className='text-sm font-semibold tracking-wide text-neutral-900 uppercase dark:text-slate-200'>
                {table.label}{' '}
                <span className='font-mono text-xs font-normal text-neutral-500 normal-case dark:text-[#9dabb9]'>
                  {table.id} · {rows.length} {rows.length === 1 ? 'row' : 'rows'}
                </span>
              </h3>
              <Link
                to={`${limsTablePath(table.id)}?search=${encodeURIComponent(library.libraryId)}`}
                className='shrink-0 text-xs font-medium text-blue-600 hover:underline dark:text-[#137fec]'
              >
                Open in table
              </Link>
            </div>
            <SimpleTable
              data={rows}
              columns={columns}
              rowKey={(row, index) => `${row.sequencing_run_id ?? 'none'}-${index}`}
            />
          </section>
        );
      })}
    </div>
  );
}
