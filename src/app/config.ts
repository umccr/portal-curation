import { env, envString, missingEnv } from '@/utils/env';
import { parseIdentityProviders } from '@/features/auth/utils/identity-providers';
import { getAppUrl } from '@/features/auth/utils/redirect-url';

/**
 * Cognito settings, read from the runtime config rather than baked into the bundle. See
 * `src/utils/env.ts` for where the values come from.
 *
 * Sign-in uses the Cognito pool `ccgcm-auth-<stage>` and the ONE public app client that every
 * portal app shares. The apps are served from the same origin (`portal.ccgcm.dev`), so Amplify's
 * tokens in localStorage, and therefore the session, are shared too: sign in to the hub and you are
 * signed in here, and signing out of one signs out of all.
 */

/**
 * Settings sign-in cannot work without. The OAuth redirect URLs are absent on purpose: this app
 * derives them from its own location (see `getAppUrl`).
 */
const REQUIRED_AUTH_KEYS = [
  'VITE_REGION',
  'VITE_OAUTH_DOMAIN',
  'VITE_COG_USER_POOL_ID',
  'VITE_COG_APP_CLIENT_ID',
] as const;

/** Names of the required settings that are missing, empty when sign-in is fully configured. */
export const missingAuthConfig = missingEnv(REQUIRED_AUTH_KEYS);

export const isAuthConfigured = missingAuthConfig.length === 0;

if (!isAuthConfigured && typeof window !== 'undefined' && import.meta.env.MODE !== 'test') {
  // Say so plainly and once. Without this, missing values reach Amplify as `undefined` and the only
  // symptom is a hosted-UI redirect to `undefined.auth.undefined.amazoncognito.com`.
  console.error(
    `[curation] Sign-in is not configured: missing ${missingAuthConfig.join(', ')}. ` +
      'Deployed, these come from /curation/env.js written by the portal env config Lambda; ' +
      'locally, from the VITE_* variables that start.sh exports.'
  );
}

const REGION = envString('VITE_REGION') ?? '';

/** `VITE_OAUTH_DOMAIN` is the Cognito domain prefix only, e.g. `ccgcm-auth-dev`. */
const OAUTH_DOMAIN = `${envString('VITE_OAUTH_DOMAIN') ?? ''}.auth.${REGION}.amazoncognito.com`;

const APP_URL = getAppUrl();

const config = {
  region: REGION,
  cognito: {
    REGION: REGION,
    USER_POOL_ID: envString('VITE_COG_USER_POOL_ID') ?? '',
    APP_CLIENT_ID: envString('VITE_COG_APP_CLIENT_ID') ?? '',
    /** Providers to offer on the sign-in page; empty means "let the hosted UI choose". */
    IDENTITY_PROVIDERS: parseIdentityProviders(env.VITE_COG_IDENTITY_PROVIDERS),
    OAUTH: {
      domain: OAUTH_DOMAIN,
      scopes: ['email', 'openid', 'aws.cognito.signin.user.admin', 'profile'],
      redirectSignIn: [APP_URL],
      redirectSignOut: [APP_URL],
      responseType: 'code' as const,
    },
  },
};

export default config;

export { REGION };
