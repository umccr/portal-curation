import type { ReactNode } from 'react';
import Skeleton from 'react-loading-skeleton';

interface StatTileProps {
  label: string;
  value: number | undefined;
  hint?: ReactNode;
  icon?: ReactNode;
  isLoading?: boolean;
}

/** A single headline number. */
export function StatTile({ label, value, hint, icon, isLoading = false }: StatTileProps) {
  return (
    <div className='flex flex-col justify-between rounded-lg border border-l-[3px] border-neutral-200 border-l-blue-500 bg-white p-4 dark:border-[#2d3540] dark:border-l-[#137fec] dark:bg-[#111418]'>
      <div className='mb-3 flex items-center justify-between gap-2'>
        <span className='text-caption font-semibold tracking-wider text-neutral-500 uppercase dark:text-[#9dabb9]'>
          {label}
        </span>
        {icon && <span className='text-neutral-400 dark:text-[#9dabb9]'>{icon}</span>}
      </div>
      <div className='text-2xl font-bold text-neutral-900 tabular-nums dark:text-white'>
        {isLoading || value === undefined ? (
          <Skeleton width={48} height={28} />
        ) : (
          value.toLocaleString()
        )}
      </div>
      {hint && <div className='mt-1 text-xs text-neutral-500 dark:text-[#9dabb9]'>{hint}</div>}
    </div>
  );
}
