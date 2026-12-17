import { createContext, useContext } from 'react';
import type { FetchUserAttributesOutput } from 'aws-amplify/auth';

export interface AuthContextValue {
  isAuthenticated: boolean;
  user: FetchUserAttributesOutput;
  groups: string[];
  isLoading: boolean;
  /** Identity providers to offer on the sign-in page, from `VITE_COG_IDENTITY_PROVIDERS`. */
  identityProviders: string[];
  /**
   * Redirect to Cognito to sign in, through `provider` when given (e.g. `AAFTest`), otherwise
   * through the hosted UI.
   */
  signIn: (provider?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used within an <AuthProvider>');
  }
  return ctx;
}
