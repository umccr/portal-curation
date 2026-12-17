import { describe, expect, it } from 'vitest';
import { getUsername } from '../string';

describe('getUsername', () => {
  it('extracts and formats username from dotted email local part', () => {
    expect(getUsername('test.name@example.com')).toBe('Test Name');
  });
});
