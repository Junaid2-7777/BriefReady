import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { benchmarkArchive } from './src/build/benchmark-archive.ts';

export default defineConfig({
  plugins: [react(), benchmarkArchive()],
  server: {
    // Playwright writes HTML snapshots during a review. Watching them reloads the app mid-request.
    watch: { ignored: ['**/.evaluation/**', '**/test-results/**', '**/playwright-report/**'] },
    fs: {
      // Preserve Vite's default private-file filters and hide nonpublished evidence in development.
      deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
        '**/.evaluation/**', '**/.impeccable/**', '**/docs/**',
      ],
    },
  },
  build: { rollupOptions: { input: { landing: 'index.html', app: 'app.html', benchmarks: 'benchmarks.html' } } },
});
