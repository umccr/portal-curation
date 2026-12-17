import { describe, expect, it } from 'vitest';
import { isRestorablePath } from '../last-visited-page';

describe('isRestorablePath', () => {
  it('accepts in-app router-relative paths (incl. query and hash)', () => {
    expect(isRestorablePath('/')).toBe(true);
    expect(isRestorablePath('/files')).toBe(true);
    expect(isRestorablePath('/files?bucket=test&page=2')).toBe(true);
    expect(isRestorablePath('/runs/workflow-runs/WF008#tab')).toBe(true);
  });

  it('rejects empty / null / undefined', () => {
    expect(isRestorablePath(null)).toBe(false);
    expect(isRestorablePath(undefined)).toBe(false);
    expect(isRestorablePath('')).toBe(false);
  });

  it('rejects protocol-relative and absolute URLs (open-redirect guard)', () => {
    expect(isRestorablePath('//evil.com')).toBe(false);
    expect(isRestorablePath('https://evil.com')).toBe(false);
    expect(isRestorablePath('http://evil.com/path')).toBe(false);
    expect(isRestorablePath('files')).toBe(false);
  });

  it("rejects Cognito's return to the app, so it never replaces the deep link", () => {
    expect(isRestorablePath('/?code=abc&state=xyz')).toBe(false);
    expect(isRestorablePath('/lims?state=xyz&code=abc')).toBe(false);
    expect(isRestorablePath('/?error=access_denied&error_description=x&state=xyz')).toBe(false);
    // Either parameter alone is an ordinary query.
    expect(isRestorablePath('/?code=abc')).toBe(true);
    expect(isRestorablePath('/?state=open')).toBe(true);
  });

  it('rejects auth routes (would trap the user on sign-in)', () => {
    expect(isRestorablePath('/auth')).toBe(false);
    expect(isRestorablePath('/auth/signin')).toBe(false);
  });
});
