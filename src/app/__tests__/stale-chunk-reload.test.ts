import { describe, expect, it, vi } from 'vitest';
import {
  handleStaleChunk,
  STALE_CHUNK_RELOAD_KEY,
  STALE_CHUNK_RELOAD_WINDOW_MS,
} from '../stale-chunk-reload';

const memoryStorage = (entries: Record<string, string> = {}) => ({
  getItem: (key: string) => entries[key] ?? null,
  setItem: (key: string, value: string) => {
    entries[key] = value;
  },
});

describe('handleStaleChunk', () => {
  it('reloads, and keeps the error from being thrown, the first time', () => {
    const storage = memoryStorage();
    const event = new Event('vite:preloadError', { cancelable: true });
    const reload = vi.fn();

    handleStaleChunk(event, storage, 1_000_000, reload);

    expect(reload).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
    expect(storage.getItem(STALE_CHUNK_RELOAD_KEY)).toBe('1000000');
  });

  it('lets a second failure soon after a reload through, so it cannot loop', () => {
    const storage = memoryStorage({ [STALE_CHUNK_RELOAD_KEY]: '1000000' });
    const event = new Event('vite:preloadError', { cancelable: true });
    const reload = vi.fn();

    handleStaleChunk(event, storage, 1_000_000 + STALE_CHUNK_RELOAD_WINDOW_MS - 1, reload);

    expect(reload).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('reloads again for a later deploy', () => {
    const storage = memoryStorage({ [STALE_CHUNK_RELOAD_KEY]: '1000000' });
    const reload = vi.fn();

    handleStaleChunk(
      new Event('vite:preloadError', { cancelable: true }),
      storage,
      1_000_000 + STALE_CHUNK_RELOAD_WINDOW_MS,
      reload
    );

    expect(reload).toHaveBeenCalledOnce();
  });
});
