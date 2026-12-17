import { type PluginOption } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import checker from 'vite-plugin-checker';
import { visualizer } from 'rollup-plugin-visualizer';

const isAnalyze = process.env.ANALYZE === '1';

// https://vite.dev/config/
export default defineConfig({
  // The portal serves this app at https://portal.ccgcm.dev/curation/ (the hub owns `/`). The
  // frontend-unimelb pipeline syncs the contents of `build/` to the bucket under `curation/`, so
  // every asset URL, the router basename (`import.meta.env.BASE_URL`) and the Cognito redirect URL
  // all derive from this one value.
  base: '/curation/',
  plugins: [
    react(),
    tailwindcss(),
    // Dev-only: `pnpm build` already runs `tsc -b` before `vite build`.
    checker({ typescript: true, enableBuild: false }),
    ...(isAnalyze
      ? [
          visualizer({
            filename: 'build/stats.html',
            gzipSize: true,
            brotliSize: true,
          }) as PluginOption,
        ]
      : []),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    target: 'esnext',
    outDir: 'build',
    // Keep source maps useful for error reporting without exposing them publicly.
    sourcemap: 'hidden',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'amplify', test: /node_modules\/aws-amplify/ },
            { name: 'data-fetch', test: /node_modules\/@tanstack\/react-query/ },
            { name: 'headlessui', test: /node_modules\/@headlessui/ },
            { name: 'icons', test: /node_modules\/lucide-react/ },
            { name: 'react-router', test: /node_modules\/react-router/ },
            {
              name: 'react-vendor',
              test: /node_modules\/(react-dom|react\/|scheduler)/,
            },
          ],
        },
      },
    },
  },
  server: {
    // Must match the Cognito client's registered local callback, http://localhost:3000/curation/.
    port: 3000,
    strictPort: true,
    open: '/curation/',
  },
  preview: {
    // Sign-in only works on the registered local origin, http://localhost:3000/curation/.
    port: 3000,
    strictPort: true,
  },
  test: {
    exclude: [...configDefaults.exclude, '**/.pnpm-store/**', '**/.worktrees/**'],
  },
});
