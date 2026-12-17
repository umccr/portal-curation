/** The prefix of every key Amplify keeps for a Cognito user pool client. */
export const COGNITO_STORAGE_PREFIX = 'CognitoIdentityServiceProvider';

/**
 * Whether Amplify may hold a session for this app client: its `LastAuthUser` key is present.
 *
 * Amplify removes that key together with the tokens, on sign-out and when the refresh token expires, but leaves other
 * keys behind (`<prefix>.<clientId>.oauthSignIn`, for one), and a rotated client ID leaves the old client's keys.
 * Checking for any Cognito key would report a session that is gone, and every page load would then fail to fetch the
 * user and show an error.
 */
export function hasCognitoSession(
  clientId: string | undefined,
  storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage
): boolean {
  if (!clientId || !storage) {
    return false;
  }
  return storage.getItem(`${COGNITO_STORAGE_PREFIX}.${clientId}.LastAuthUser`) !== null;
}
