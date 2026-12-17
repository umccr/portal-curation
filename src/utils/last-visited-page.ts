// ---------------------------------------------------------------------------
// Helpers for the "remember last visited page" feature.
// The last authenticated route is persisted to localStorage and restored after
// a logout → login round-trip (see hooks/useLastVisitedPage.ts).
// ---------------------------------------------------------------------------

/**
 * Guards a persisted path before it is used as a post-login redirect target.
 *
 * Accepts only router-relative in-app paths, rejecting:
 * - empty / null values
 * - protocol-relative URLs (`//evil.com`) and absolute URLs — open-redirect risk
 * - the auth routes themselves (would trap the user on the sign-in screen)
 * - Cognito's return to the app (`?code=…&state=…`, or `?error=…&state=…`): it lands on a
 *   protected route before the code is exchanged, and saving it would overwrite the deep link
 *   the user signed in for, then send them back to a URL holding a spent code
 */
export function isRestorablePath(path: string | null | undefined): path is string {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.startsWith('/auth')
  ) {
    return false;
  }
  const query = new URL(path, 'https://app.invalid').searchParams;
  return !(query.has('state') && (query.has('code') || query.has('error')));
}
