import { defineConfig } from '@playwright/test';

const PORT = 4317;
const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : 4,
  reporter: ci ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // PW_CHANNEL=msedge or chrome uses the browser already on your computer
    channel: process.env.PW_CHANNEL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  // serves dist/ with the headers and clean URLs from vercel.json, which `vite preview` ignores
  webServer: { command: `node tests/server.mjs ${PORT}`, port: PORT, reuseExistingServer: false },
});
