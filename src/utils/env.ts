/**
 * Runtime configuration, merged over the values Vite inlined at build time.
 *
 * The portal builds this app once per environment pipeline and must not bake environment-specific
 * values into the bundle. Deployed, the portal's env config Lambda writes `/curation/env.js`, which
 * sets `window.config` before the app module runs (see the script tag in index.html). Locally,
 * `start.sh` exports the same keys as `VITE_*` variables and `public/env.js` is an empty placeholder.
 *
 * `window.config` is merged **per key** rather than replacing the whole object: a partially
 * populated `env.js` must not silently revert every other key to whatever the build inlined, since
 * on the portal that would mean falling back to a different environment's settings.
 *
 * Values are usually strings, but `env.js` may also carry JSON values such as the
 * `VITE_COG_IDENTITY_PROVIDERS` array, so consumers that need a list parse defensively.
 */

export type EnvValue = string | readonly string[] | undefined;
type EnvRecord = Record<string, EnvValue>;

declare global {
  interface Window {
    /** The portal's runtime config, set by this app's env.js. */
    config?: Record<string, unknown>;
  }
}

const buildTimeEnv = import.meta.env as unknown as EnvRecord;

function isUsable(value: unknown): value is string | readonly string[] {
  if (typeof value === 'string') return value !== '';
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function runtimeConfig(): EnvRecord {
  const config = typeof window === 'undefined' ? undefined : window.config;
  const usable: EnvRecord = {};
  for (const [key, value] of Object.entries(config ?? {})) {
    // Drop empty and non-string values so a key present-but-unset in env.js does not mask the
    // build-time one.
    if (isUsable(value)) usable[key] = value;
  }
  return usable;
}

export const env: EnvRecord = { ...buildTimeEnv, ...runtimeConfig() };

/** A config value as a string, or `undefined` when absent (or not a string). */
export function envString(name: string): string | undefined {
  const value = env[name];
  return typeof value === 'string' ? value : undefined;
}

/** Names from `required` that are absent or empty, in the order given. */
export function missingEnv(required: readonly string[]): string[] {
  return required.filter((name) => {
    const value = env[name];
    return value === undefined || value.length === 0;
  });
}
