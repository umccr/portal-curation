import { Link } from 'react-router';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface LimsNotFoundProps {
  title: string;
  description: string;
}

/** In-shell "not found" state for an unknown table or library. */
export function LimsNotFound({ title, description }: LimsNotFoundProps) {
  return (
    <div className='flex flex-col items-center justify-center px-4 py-16 text-center'>
      <div className='mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-[#1e252e]'>
        <SearchX className='h-6 w-6 text-neutral-400 dark:text-[#9dabb9]' />
      </div>
      <p className='text-sm font-semibold tracking-widest text-blue-600 uppercase dark:text-[#137fec]'>
        404
      </p>
      <h2 className='mt-1 text-lg font-semibold text-neutral-900 dark:text-white'>{title}</h2>
      <p className='mt-2 max-w-md text-sm text-neutral-600 dark:text-[#9dabb9]'>{description}</p>
      <Button asChild variant='outline' className='mt-6'>
        <Link to='/'>
          <ArrowLeft className='h-4 w-4' />
          Back to overview
        </Link>
      </Button>
    </div>
  );
}
