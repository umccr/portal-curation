// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * `src/utils/env.ts` resolves its value once at module load, so each case re-imports it with a fresh
 * module registry after setting up `window.config`.
 *
 * Build-time values are only ever a fallback, and a partially populated `env.js` must not drag
 * unrelated keys back to whatever the build inlined.
 */
async function loadEnv(config?: Record<string, unknown>) {
  vi.resetModules();
  if (config === undefined) {
    delete (window as { config?: unknown }).config;
  } else {
    window.config = config;
  }
  return import('../env');
}

let originalConfig: unknown;

beforeEach(() => {
  originalConfig = (window as { config?: unknown }).config;
  vi.stubEnv('VITE_REGION', 'build-time-region');
  vi.stubEnv('VITE_COG_USER_POOL_ID', 'build-time-pool');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  if (originalConfig === undefined) {
    delete (window as { config?: unknown }).config;
  } else {
    (window as { config?: unknown }).config = originalConfig;
  }
});

describe('env', () => {
  it('falls back to build-time values when env.js has not populated window.config', async () => {
    const { env } = await loadEnv({});

    expect(env.VITE_REGION).toBe('build-time-region');
    expect(env.VITE_COG_USER_POOL_ID).toBe('build-time-pool');
  });

  it('falls back to build-time values when window.config is absent entirely', async () => {
    const { env } = await loadEnv(undefined);

    expect(env.VITE_REGION).toBe('build-time-region');
  });

  it('prefers runtime values over build-time ones', async () => {
    const { env } = await loadEnv({
      VITE_REGION: 'runtime-region',
      VITE_COG_USER_POOL_ID: 'runtime-pool',
    });

    expect(env.VITE_REGION).toBe('runtime-region');
    expect(env.VITE_COG_USER_POOL_ID).toBe('runtime-pool');
  });

  it('merges per key, so a partial env.js does not revert the other keys', async () => {
    const { env } = await loadEnv({ VITE_REGION: 'runtime-region' });

    expect(env.VITE_REGION).toBe('runtime-region');
    expect(env.VITE_COG_USER_POOL_ID).toBe('build-time-pool');
  });

  it('ignores empty and non-string runtime values rather than masking a build-time one', async () => {
    const { env } = await loadEnv({
      VITE_REGION: '',
      VITE_COG_USER_POOL_ID: undefined,
      VITE_OAUTH_DOMAIN: 42,
    });

    expect(env.VITE_REGION).toBe('build-time-region');
    expect(env.VITE_COG_USER_POOL_ID).toBe('build-time-pool');
    expect(env.VITE_OAUTH_DOMAIN).toBeUndefined();
  });

  it('keeps a JSON array from env.js, such as the identity providers', async () => {
    const { env, envString } = await loadEnv({ VITE_COG_IDENTITY_PROVIDERS: ['AAFTest'] });

    expect(env.VITE_COG_IDENTITY_PROVIDERS).toEqual(['AAFTest']);
    expect(envString('VITE_COG_IDENTITY_PROVIDERS')).toBeUndefined();
    expect(envString('VITE_REGION')).toBe('build-time-region');
  });
});

describe('missingEnv', () => {
  it('reports nothing when every name is populated', async () => {
    const { missingEnv } = await loadEnv({ VITE_OAUTH_DOMAIN: 'ccgcm-auth-dev' });

    expect(missingEnv(['VITE_REGION', 'VITE_OAUTH_DOMAIN'])).toEqual([]);
  });

  it('names the absent and the empty, in the order given', async () => {
    const { missingEnv } = await loadEnv({ VITE_OAUTH_DOMAIN: '' });

    expect(missingEnv(['VITE_OAUTH_DOMAIN', 'VITE_COG_APP_CLIENT_ID'])).toEqual([
      'VITE_OAUTH_DOMAIN',
      'VITE_COG_APP_CLIENT_ID',
    ]);
  });
});
