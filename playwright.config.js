// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Sobe um servidor estático local e roda os testes E2E contra ele.
 * https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8080',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    // SERVE_DIR=dist permite testar o build minificado (npm run test:dist)
    command: `npx http-server ${process.env.SERVE_DIR || '.'} -p 8080 -c-1`,
    url: 'http://localhost:8080',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
