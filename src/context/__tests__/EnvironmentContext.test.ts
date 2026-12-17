import { describe, expect, it } from 'vitest';
import {
  DEPLOYED_ENVIRONMENTS,
  ENVIRONMENT_HOSTNAMES,
  buildEnvironmentUrl,
  getEnvironmentLabel,
  isDevEnvironment,
  resolveEnvironmentFromHostname,
} from '../environment-resolver';

describe('resolveEnvironmentFromHostname', () => {
  it('resolves local hostnames', () => {
    expect(resolveEnvironmentFromHostname('localhost')).toBe('local');
    expect(resolveEnvironmentFromHostname('127.0.0.1')).toBe('local');
    expect(resolveEnvironmentFromHostname('[::1]')).toBe('local');
  });

  it('resolves the dev portal hostname', () => {
    expect(resolveEnvironmentFromHostname('portal.ccgcm.dev')).toBe('dev');
  });

  it('resolves the prod portal hostname', () => {
    expect(resolveEnvironmentFromHostname('portal.ccgcm.org')).toBe('prod');
  });

  it('no longer recognises the legacy umccr.org hostnames', () => {
    expect(resolveEnvironmentFromHostname('portal.umccr.org')).toBe('dev');
    expect(resolveEnvironmentFromHostname('portal.prod.umccr.org')).toBe('dev');
  });

  it('defaults to dev for unknown hostnames', () => {
    expect(resolveEnvironmentFromHostname('example.com')).toBe('dev');
  });
});

describe('ENVIRONMENT_HOSTNAMES', () => {
  it('maps each deployed environment to its portal hostname', () => {
    expect(DEPLOYED_ENVIRONMENTS).toEqual(['dev', 'prod']);
    expect(ENVIRONMENT_HOSTNAMES).toEqual({
      dev: 'portal.ccgcm.dev',
      prod: 'portal.ccgcm.org',
    });
  });
});

describe('buildEnvironmentUrl', () => {
  it('swaps only the hostname, preserving path (incl. /curation/), query and hash', () => {
    const current = 'https://portal.ccgcm.dev/curation/curation-lims?search=L99&page=2';
    expect(buildEnvironmentUrl('prod', current)).toBe(
      'https://portal.ccgcm.org/curation/curation-lims?search=L99&page=2'
    );
  });

  it('preserves the hash fragment', () => {
    expect(buildEnvironmentUrl('dev', 'https://portal.ccgcm.org/curation/lims/lims#top')).toBe(
      'https://portal.ccgcm.dev/curation/lims/lims#top'
    );
  });

  it('upgrades the local dev server to https on the default port', () => {
    expect(buildEnvironmentUrl('dev', 'http://localhost:3000/curation/?page=3')).toBe(
      'https://portal.ccgcm.dev/curation/?page=3'
    );
  });

  it('falls back to the environment app root without a current page', () => {
    expect(buildEnvironmentUrl('dev')).toBe(`https://portal.ccgcm.dev${import.meta.env.BASE_URL}`);
  });
});

describe('isDevEnvironment', () => {
  it('treats local as dev so dev-only features stay available on localhost', () => {
    expect(isDevEnvironment('local')).toBe(true);
    expect(isDevEnvironment('dev')).toBe(true);
    expect(isDevEnvironment('prod')).toBe(false);
  });
});

describe('getEnvironmentLabel', () => {
  it('returns the friendly label for each environment', () => {
    expect(getEnvironmentLabel('local')).toBe('Local');
    expect(getEnvironmentLabel('dev')).toBe('Dev');
    expect(getEnvironmentLabel('prod')).toBe('Prod');
  });
});
