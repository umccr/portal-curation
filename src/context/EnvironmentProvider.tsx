import { useMemo, type ReactNode } from 'react';
import { EnvironmentContext, type EnvironmentContextValue } from './environment-context';
import { getEnvironmentLabel, resolveEnvironmentFromHostname } from './environment-resolver';

export function EnvironmentProvider({ children }: { children: ReactNode }) {
  const currentHostname =
    typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : 'localhost';

  const value = useMemo<EnvironmentContextValue>(() => {
    const environment = resolveEnvironmentFromHostname(currentHostname);
    return {
      environment,
      label: getEnvironmentLabel(environment),
    };
  }, [currentHostname]);

  return <EnvironmentContext.Provider value={value}>{children}</EnvironmentContext.Provider>;
}
