import { describe, expect, it } from 'vitest';
import { COGNITO_STORAGE_PREFIX, hasCognitoSession } from '../cognito-session';

const storageWith = (entries: Record<string, string>): Pick<Storage, 'getItem'> => ({
  getItem: (key) => entries[key] ?? null,
});

describe('hasCognitoSession', () => {
  it("is true while this client's LastAuthUser is stored", () => {
    const storage = storageWith({ [`${COGNITO_STORAGE_PREFIX}.client-a.LastAuthUser`]: 'user-1' });
    expect(hasCognitoSession('client-a', storage)).toBe(true);
  });

  it('is false once Amplify cleared the tokens but left oauthSignIn behind', () => {
    const storage = storageWith({
      [`${COGNITO_STORAGE_PREFIX}.client-a.oauthSignIn`]: 'true,false',
    });
    expect(hasCognitoSession('client-a', storage)).toBe(false);
  });

  it("ignores another client's keys, such as a rotated client ID's", () => {
    const storage = storageWith({
      [`${COGNITO_STORAGE_PREFIX}.old-client.LastAuthUser`]: 'user-1',
    });
    expect(hasCognitoSession('client-a', storage)).toBe(false);
  });

  it('is false without a client ID or storage', () => {
    expect(hasCognitoSession(undefined, storageWith({}))).toBe(false);
    expect(hasCognitoSession('client-a', undefined)).toBe(false);
  });
});
