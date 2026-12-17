/**
 * Where Cognito returns the user after sign-in and sign-out: this app's own root,
 * `https://portal.ccgcm.dev/curation/` deployed and `http://localhost:3000/curation/` locally.
 *
 * Derived from the current origin plus Vite's base path, so it is right in every environment with
 * no per-environment config. The runtime config's `VITE_OAUTH_REDIRECT_IN`/`_OUT` hold the same URL
 * when deployed, but are not used: locally there is no env.js to carry them.
 *
 * Cognito matches redirect URLs exactly, and the registered form keeps the trailing slash, which
 * `BASE_URL` (`/curation/`) already ends in. The URL must be registered as a callback and sign-out
 * URL on the shared portal app client before a change here ships, or the hosted UI rejects sign-in
 * with `redirect_mismatch`.
 */
export function buildAppUrl(origin: string, baseUrl: string): string {
  const base = baseUrl.startsWith('/') ? baseUrl : `/${baseUrl}`;
  return `${origin.replace(/\/+$/, '')}${base.endsWith('/') ? base : `${base}/`}`;
}

/** This app's redirect URL in the running browser; empty outside one. */
export function getAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return buildAppUrl(window.location.origin, import.meta.env.BASE_URL);
}
