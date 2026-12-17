import { FlaskConical } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';

/**
 * Says plainly that everything on screen is synthetic. Remove once the pages read the warehouse
 * API instead of the mock in `src/features/lims/api/`.
 */
export function MockDataBadge() {
  return (
    <Tooltip delayDuration={100}>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className='text-caption inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-100 px-2.5 py-1 font-semibold tracking-wider text-amber-800 uppercase focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none dark:border-amber-900/40 dark:bg-amber-500/10 dark:text-amber-400'
        >
          <FlaskConical className='h-3.5 w-3.5' aria-hidden='true' />
          Mock data
        </span>
      </TooltipTrigger>
      <TooltipContent side='bottom' variant='light' size='md'>
        Every row is synthetic demo data. Nothing here comes from the warehouse.
      </TooltipContent>
    </Tooltip>
  );
}
