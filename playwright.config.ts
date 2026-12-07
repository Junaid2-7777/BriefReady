import { defineConfig } from '@playwright/test';

const live = process.env.BRIEFREADY_LIVE_URL;
const local = 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: './e2e',
  timeout: 80_000,
  expect: { timeout: 45_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: live || local, trace: 'retain-on-failure', browserName: 'chromium' },
  webServer: live ? undefined : { command: 'npm run dev', url: local, reuseExistingServer: true },
});
