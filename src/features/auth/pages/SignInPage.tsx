import { useState } from 'react';
import { Navigate } from 'react-router';
import { ClipboardCheck, Loader2, LogIn } from 'lucide-react';
import { useAuthContext } from '@/context/auth-context';
import { useLastVisitedPage } from '@/hooks/useLastVisitedPage';
import { isRestorablePath } from '@/utils/last-visited-page';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { identityProviderLabel } from '../utils/identity-providers';
// Imported, not served from public/, so the build fingerprints it (and adds the base): the deploy
// caches every file but the shell for a year, and an unhashed name would keep an old logo that long.
import UOM_LOGO_URL from '@/assets/uomlogo.png';

/** Sentinel for the generic "Sign in" button (hosted UI, no provider). */
const HOSTED_UI = '';

function Copyright() {
  return (
    <p className='text-xs text-slate-400 dark:text-slate-500'>
      &copy; {new Date().getFullYear()} University of Melbourne Centre for Cancer Research
    </p>
  );
}

interface SignInButtonProps {
  label: string;
  isPending: boolean;
  disabled: boolean;
  onClick: () => void;
}

function SignInButton({ label, isPending, disabled, onClick }: SignInButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      size='lg'
      className='w-full gap-3 border border-slate-700 bg-white/7 py-5 text-sm font-medium text-white shadow-sm transition-all hover:bg-white/12 focus-visible:ring-blue-500/40 disabled:opacity-60'
    >
      {isPending ? <Loader2 className='h-5 w-5 animate-spin' /> : <LogIn className='h-5 w-5' />}
      {isPending ? 'Redirecting…' : label}
    </Button>
  );
}

export function SignInPage() {
  const { isAuthenticated, isLoading, identityProviders, signIn } = useAuthContext();
  const [lastVisitedPage] = useLastVisitedPage();
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate replace to={isRestorablePath(lastVisitedPage) ? lastVisitedPage : '/'} />;
  }

  const startSignIn = (provider: string) => {
    setPendingProvider(provider);
    void signIn(provider || undefined).finally(() => setPendingProvider(null));
  };

  // One button per configured provider; with none configured, one button for the hosted UI.
  const buttons =
    identityProviders.length > 0
      ? identityProviders.map((provider) => ({
          id: provider,
          label: identityProviderLabel(provider),
        }))
      : [{ id: HOSTED_UI, label: 'Sign in' }];

  return (
    <div className='relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950'>
      {/* Background layers */}
      <div
        className='absolute inset-0'
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 80% 60% at 20% 100%, rgba(15, 80, 160, 0.35), transparent)',
            'radial-gradient(ellipse 60% 50% at 80% 0%, rgba(6, 40, 100, 0.4), transparent)',
            'radial-gradient(ellipse 40% 40% at 50% 50%, rgba(30, 60, 120, 0.15), transparent)',
          ].join(', '),
        }}
      />
      <div
        className='absolute inset-0 opacity-[0.03]'
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 30h60M30 0v60' stroke='%23fff' stroke-width='.5' fill='none'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Content */}
      <div className='relative z-10 mx-auto w-full max-w-md px-6'>
        {/* Logo + branding */}
        <div className='mb-8 flex flex-col items-center gap-4'>
          <div className='bg-primary shadow-primary/30 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg'>
            <ClipboardCheck className='text-primary-foreground h-7 w-7' />
          </div>
          <div className='text-center'>
            <h1 className='text-2xl font-bold tracking-tight text-white'>CCGCM</h1>
            <p className='mt-1 text-xs font-medium tracking-widest text-slate-400 uppercase'>
              Curation Portal
            </p>
          </div>
        </div>

        {/* Sign-in card */}
        <Card className='border-slate-800/60 bg-slate-900/70 shadow-2xl shadow-black/40 backdrop-blur-xl'>
          <CardContent className='space-y-6 p-8'>
            <div className='space-y-2 text-center'>
              <h2 className='text-lg font-semibold text-white'>Welcome back</h2>
              <p className='text-sm leading-relaxed text-slate-400'>
                Sign in to access the curation team&apos;s LIMS tables. Your session is shared with
                the other portal apps.
              </p>
            </div>

            <div className='space-y-3'>
              {buttons.map((button) => (
                <SignInButton
                  key={button.id || 'hosted-ui'}
                  label={button.label}
                  isPending={pendingProvider === button.id}
                  disabled={isLoading || pendingProvider !== null}
                  onClick={() => startSignIn(button.id)}
                />
              ))}
            </div>

            <div className='flex items-center gap-3'>
              <div className='h-px flex-1 bg-slate-800' />
              <span className='text-caption font-medium tracking-wider text-slate-600 uppercase'>
                Secure sign-in
              </span>
              <div className='h-px flex-1 bg-slate-800' />
            </div>

            <p className='text-center text-xs leading-relaxed text-slate-500'>
              Access is restricted to authorised personnel. By signing in you agree to the
              organisation&apos;s data governance policies.
            </p>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className='mt-8 flex flex-col items-center gap-3'>
          <img
            src={UOM_LOGO_URL}
            alt='University of Melbourne'
            className='h-8 opacity-60 brightness-200 grayscale transition-opacity hover:opacity-80'
          />
          <Copyright />
        </div>
      </div>
    </div>
  );
}
