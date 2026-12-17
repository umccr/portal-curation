import { Link } from 'react-router';

/**
 * A table row's library ID as a real link, so the library opens from the keyboard too; the row's
 * click handler serves the mouse. The click stops here, or the row would navigate a second time.
 */
export function LibraryLink({ libraryId }: { libraryId: string }) {
  return (
    <Link
      to={`/libraries/${encodeURIComponent(libraryId)}`}
      onClick={(event) => event.stopPropagation()}
      className='font-mono text-xs font-medium text-blue-600 hover:underline dark:text-[#137fec]'
    >
      {libraryId}
    </Link>
  );
}
