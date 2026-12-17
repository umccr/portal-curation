import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import { PillTag } from '@/components/ui/PillTag';
import { formatTableDate } from '@/utils/timeFormat';
import { limsTablePath, type LimsTable } from '../data/tables';
import type { LimsTableSummary } from '../api';

interface LimsTableTileProps {
  table: LimsTable;
  summary: LimsTableSummary | undefined;
}

/** A table's row count and latest load, linking to the table's page. */
export function LimsTableTile({ table, summary }: LimsTableTileProps) {
  return (
    <Link
      to={limsTablePath(table.id)}
      className='group flex flex-col justify-between gap-3 rounded-lg border border-neutral-200 bg-white p-4 transition-colors hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none dark:border-[#2d3540] dark:bg-[#111418] dark:hover:border-[#137fec]/50'
    >
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0'>
          <div className='truncate text-sm font-semibold text-neutral-900 dark:text-white'>
            {table.label}
          </div>
          <div className='text-caption truncate font-mono text-neutral-500 dark:text-[#9dabb9]'>
            {table.id}
          </div>
        </div>
        <PillTag variant='neutral'>{table.mart}</PillTag>
      </div>

      <div>
        <div className='text-2xl font-bold text-neutral-900 tabular-nums dark:text-white'>
          {summary ? summary.rowCount.toLocaleString() : <Skeleton width={48} height={28} />}
          <span className='ml-1.5 text-xs font-medium text-neutral-500 dark:text-[#9dabb9]'>
            rows
          </span>
        </div>
        <div className='mt-1 text-xs text-neutral-500 dark:text-[#9dabb9]'>
          {summary ? (
            <>
              {summary.libraryCount.toLocaleString()} libraries
              {summary.latestLoad && <> · last load {formatTableDate(summary.latestLoad)}</>}
            </>
          ) : (
            <Skeleton width={160} height={12} />
          )}
        </div>
      </div>

      <div className='flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-[#137fec]'>
        Open table
        <ArrowRight className='h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5' />
      </div>
    </Link>
  );
}
