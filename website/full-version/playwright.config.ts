import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3100';
export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL || undefined,
    launchOptions: {args:['--disable-webgl']},
    reducedMotion: 'reduce',
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'pnpm start -p 3100',
    env: { CP_DESIGN: "1" },
    url: baseURL + '/fr',
    reuseExistingServer: false,
  },
});
