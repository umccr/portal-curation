// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { buildAppUrl, getAppUrl } from '../redirect-url';

describe('buildAppUrl', () => {
  it('is the origin plus /curation/, with the trailing slash Cognito has registered', () => {
    expect(buildAppUrl('https://portal.ccgcm.dev', '/curation/')).toBe(
      'https://portal.ccgcm.dev/curation/'
    );
    expect(buildAppUrl('http://localhost:3000', '/curation/')).toBe(
      'http://localhost:3000/curation/'
    );
    expect(buildAppUrl('https://portal.ccgcm.org', '/curation/')).toBe(
      'https://portal.ccgcm.org/curation/'
    );
  });

  it('normalises a missing or doubled slash', () => {
    expect(buildAppUrl('https://portal.ccgcm.dev/', '/curation/')).toBe(
      'https://portal.ccgcm.dev/curation/'
    );
    expect(buildAppUrl('https://portal.ccgcm.dev', '/curation')).toBe(
      'https://portal.ccgcm.dev/curation/'
    );
    expect(buildAppUrl('https://portal.ccgcm.dev', 'curation/')).toBe(
      'https://portal.ccgcm.dev/curation/'
    );
  });
});

describe('getAppUrl', () => {
  it('uses the running page origin and the Vite base path', () => {
    expect(getAppUrl()).toBe(`${window.location.origin}${import.meta.env.BASE_URL}`);
  });
});
