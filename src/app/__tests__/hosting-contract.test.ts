import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import viteConfig from '../../../vite.config';

/**
 * The frontend-unimelb `PortalCurationApp` pipeline relies on these: it builds with
 * `pnpm build`, syncs the contents of `build/` to the bucket under `curation/`, and the portal's env
 * config Lambda writes `/curation/env.js`. Change them only together with that pipeline.
 */
const readRepoFile = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), 'utf8');

describe('hosting contract', () => {
  it('builds for the /curation/ prefix into build/ with hidden source maps', () => {
    expect(viteConfig.base).toBe('/curation/');
    expect(viteConfig.build?.outDir).toBe('build');
    expect(viteConfig.build?.sourcemap).toBe('hidden');
  });

  it('serves the dev server at the registered local callback port', () => {
    expect(viteConfig.server?.port).toBe(3000);
    expect(viteConfig.server?.strictPort).toBe(true);
  });

  it('loads the runtime env.js before the app module', () => {
    const html = readRepoFile('index.html');
    const envScript = html.indexOf('<script src="/env.js"></script>');
    const appModule = html.indexOf('<script type="module" src="/src/app/main.tsx"></script>');

    expect(envScript).toBeGreaterThan(-1);
    expect(appModule).toBeGreaterThan(envScript);
    expect(html).toContain('<title>Curation Portal</title>');
  });

  it('ships only an empty local env.js placeholder', () => {
    expect(readRepoFile('public/env.js')).toMatch(/^window\.config = \{\};$/m);
  });

  it('pins pnpm through packageManager and Node 24 through .nvmrc', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as { packageManager?: string };

    expect(pkg.packageManager).toMatch(/^pnpm@12\.29\.0\+sha512\./);
    expect(readRepoFile('.nvmrc').trim()).toBe('24');
  });
});
