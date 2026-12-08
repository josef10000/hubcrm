import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4175';
const outDir = 'tests/workspace-browser/dist';

export default defineConfig({
  testDir: './tests/workspace-browser',
  // Authenticated route loads and Phaser screenshots can compete for CPU on CI.
  timeout: 90_000,
  expect: { timeout: 20_000 },
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `vite build --config tests/workspace-browser/vite.config.ts --outDir ${outDir} && vite preview --outDir ${outDir} --host 127.0.0.1 --port 4175 --strictPort`,
    url: baseURL,
    timeout: 120_000,
  },
});
