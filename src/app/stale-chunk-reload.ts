import { STORAGE_PREFIX } from '@/utils/storage-keys';

/** When the last reload for a failed chunk happened, in sessionStorage (per tab). */
export const STALE_CHUNK_RELOAD_KEY = `${STORAGE_PREFIX}:stale-chunk-reload`;

/** A second failure this soon after a reload is left to the error page. */
export const STALE_CHUNK_RELOAD_WINDOW_MS = 60_000;

/**
 * Handles Vite's `vite:preloadError`: a page's lazy chunk failed to load. Each deploy deletes the
 * previous build's hashed files, so a tab opened before it cannot fetch a page it has not visited
 * yet. Reloading fetches the new shell and its chunks. Only once a minute, so a chunk missing from
 * the new build too cannot loop; the error then reaches the router's error page as before.
 */
export function handleStaleChunk(
  event: Event,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  now: number,
  reload: () => void
): void {
  const last = Number(storage.getItem(STALE_CHUNK_RELOAD_KEY) ?? 0);
  if (now - last < STALE_CHUNK_RELOAD_WINDOW_MS) {
    return;
  }
  storage.setItem(STALE_CHUNK_RELOAD_KEY, String(now));
  event.preventDefault();
  reload();
}
