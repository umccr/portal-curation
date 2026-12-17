import type { SignInWithRedirectInput } from 'aws-amplify/auth';

/**
 * Identity providers offered on the sign-in page, from `VITE_COG_IDENTITY_PROVIDERS`.
 *
 * Every portal app shares one Cognito public client (`ccgcm-portal-dev`), so the providers enabled
 * on that client are the same for all of them. The value arrives in one of two shapes:
 * - deployed, from env.js: a JSON array such as `["AAFTest"]`;
 * - locally, from a Vite env variable: a comma-separated string such as `AAFTest,Google`.
 * It may also be absent, in which case the page shows a single "Sign in" button that opens the
 * Cognito hosted UI and lets it list the providers.
 */

/** Cognito's built-in social providers, which Amplify takes by name rather than as `custom`. */
const SOCIAL_PROVIDERS = new Set(['Amazon', 'Apple', 'Facebook', 'Google']);

const PROVIDER_LABELS: Record<string, string> = {
  AAFTest: 'Sign in with AAF (test)',
  AAF: 'Sign in with AAF',
  Google: 'Sign in with Google',
};

/**
 * Parse the configured providers into a de-duplicated list of names, in the order given.
 * Accepts an array, a JSON array string, or a comma-separated string; anything else yields `[]`.
 */
export function parseIdentityProviders(value: unknown): string[] {
  let names: unknown[] = [];

  if (Array.isArray(value)) {
    names = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        names = Array.isArray(parsed) ? parsed : [];
      } catch {
        names = [];
      }
    } else {
      names = trimmed.split(',');
    }
  }

  const providers = names
    .filter((name): name is string => typeof name === 'string')
    .map((name) => name.trim())
    .filter(Boolean);

  return [...new Set(providers)];
}

/** Button label for a provider. */
export function identityProviderLabel(provider: string): string {
  return PROVIDER_LABELS[provider] ?? `Sign in with ${provider}`;
}

/**
 * The `signInWithRedirect` input for a provider: social providers by name (`provider: 'Google'`),
 * every other provider (SAML or OIDC, such as AAF) as `provider: { custom: name }`. With no
 * provider, Amplify opens the hosted UI.
 */
export function signInWithRedirectInput(provider?: string): SignInWithRedirectInput | undefined {
  if (!provider) return undefined;
  if (SOCIAL_PROVIDERS.has(provider)) {
    return { provider: provider as 'Amazon' | 'Apple' | 'Facebook' | 'Google' };
  }
  return { provider: { custom: provider } };
}
