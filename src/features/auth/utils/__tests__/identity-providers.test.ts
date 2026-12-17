import { describe, expect, it } from 'vitest';
import {
  identityProviderLabel,
  parseIdentityProviders,
  signInWithRedirectInput,
} from '../identity-providers';

describe('parseIdentityProviders', () => {
  it('reads an array, as env.js provides it', () => {
    expect(parseIdentityProviders(['AAFTest'])).toEqual(['AAFTest']);
    expect(parseIdentityProviders(['AAFTest', 'Google'])).toEqual(['AAFTest', 'Google']);
  });

  it('reads a JSON array string', () => {
    expect(parseIdentityProviders('["AAFTest", "Google"]')).toEqual(['AAFTest', 'Google']);
  });

  it('reads a comma-separated string, as a local Vite env variable provides it', () => {
    expect(parseIdentityProviders('AAFTest')).toEqual(['AAFTest']);
    expect(parseIdentityProviders(' AAFTest , Google ,')).toEqual(['AAFTest', 'Google']);
  });

  it('gives no providers when the value is absent, empty or malformed', () => {
    expect(parseIdentityProviders(undefined)).toEqual([]);
    expect(parseIdentityProviders(null)).toEqual([]);
    expect(parseIdentityProviders('')).toEqual([]);
    expect(parseIdentityProviders('  ')).toEqual([]);
    expect(parseIdentityProviders('[not json')).toEqual([]);
    expect(parseIdentityProviders(42)).toEqual([]);
  });

  it('drops blanks, non-strings and duplicates, keeping the order given', () => {
    expect(parseIdentityProviders(['Google', '', 7, 'AAFTest', 'Google'])).toEqual([
      'Google',
      'AAFTest',
    ]);
  });
});

describe('identityProviderLabel', () => {
  it('names the known providers', () => {
    expect(identityProviderLabel('AAFTest')).toBe('Sign in with AAF (test)');
    expect(identityProviderLabel('AAF')).toBe('Sign in with AAF');
    expect(identityProviderLabel('Google')).toBe('Sign in with Google');
  });

  it('falls back to the provider name', () => {
    expect(identityProviderLabel('Okta')).toBe('Sign in with Okta');
  });
});

describe('signInWithRedirectInput', () => {
  it('passes a custom (SAML/OIDC) provider as `custom`', () => {
    expect(signInWithRedirectInput('AAFTest')).toEqual({ provider: { custom: 'AAFTest' } });
    expect(signInWithRedirectInput('AAF')).toEqual({ provider: { custom: 'AAF' } });
  });

  it('passes a Cognito social provider by name', () => {
    expect(signInWithRedirectInput('Google')).toEqual({ provider: 'Google' });
  });

  it('passes nothing for the hosted UI', () => {
    expect(signInWithRedirectInput()).toBeUndefined();
    expect(signInWithRedirectInput('')).toBeUndefined();
  });
});
