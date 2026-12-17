// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import uomLogoUrl from '@/assets/uomlogo.png';
import { AuthContext, type AuthContextValue } from '@/context/auth-context';
import { SignInPage } from '../SignInPage';

function renderSignIn(overrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    isAuthenticated: false,
    user: {},
    groups: [],
    isLoading: false,
    identityProviders: [],
    signIn: vi.fn(() => Promise.resolve()),
    logout: vi.fn(() => Promise.resolve()),
    ...overrides,
  };

  render(
    <MemoryRouter initialEntries={['/auth/signin']}>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route path='/auth/signin' element={<SignInPage />} />
          <Route path='/' element={<p>Overview page</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );

  return value;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('SignInPage', () => {
  it('shows one button per configured provider', () => {
    renderSignIn({ identityProviders: ['AAFTest', 'AAF', 'Google', 'Okta'] });

    const labels = screen.getAllByRole('button').map((button) => button.textContent);
    expect(labels).toEqual([
      'Sign in with AAF (test)',
      'Sign in with AAF',
      'Sign in with Google',
      'Sign in with Okta',
    ]);
  });

  it('signs in through the provider whose button was clicked', async () => {
    const { signIn } = renderSignIn({ identityProviders: ['AAFTest', 'Google'] });

    await userEvent.click(screen.getByRole('button', { name: 'Sign in with AAF (test)' }));

    expect(signIn).toHaveBeenCalledExactlyOnceWith('AAFTest');
  });

  it('shows a single hosted-UI "Sign in" button when no provider is configured', async () => {
    const { signIn } = renderSignIn({ identityProviders: [] });

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toBe('Sign in');

    await userEvent.click(buttons[0]);
    expect(signIn).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('never offers a hard-coded Google button', () => {
    renderSignIn({ identityProviders: ['AAFTest'] });

    expect(screen.queryByText(/Google/)).toBeNull();
  });

  it('carries the curation portal branding', () => {
    renderSignIn();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('CCGCM');
    expect(screen.getByText('Curation Portal')).toBeTruthy();
    expect(screen.getByAltText('University of Melbourne').getAttribute('src')).toBe(uomLogoUrl);
  });

  it('sends a signed-in user on to the app', () => {
    renderSignIn({ isAuthenticated: true });

    expect(screen.getByText('Overview page')).toBeTruthy();
  });
});
