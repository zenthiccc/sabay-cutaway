import { defineConfig, devices } from '@playwright/test'
// GitHub's machines have few cores and no graphics chip, so there each step gets more time and one browser runs at once.
const ci = !!process.env.CI
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: ci ? 1 : 6, timeout: ci ? 150_000 : 40_000, reporter: ci ? 'list' : 'line',
  expect: { timeout: ci ? 25_000 : 5000 },
  use: { baseURL: 'http://localhost:4199', actionTimeout: ci ? 30_000 : 8000 },
  webServer: { command: 'npx vite preview --port 4199 --strictPort', url: 'http://localhost:4199', reuseExistingServer: true },
  projects: [
    { name: 'chrome', grepInvert: /@small/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'safari', grepInvert: /@small|@chrome/, use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', use: { ...devices['iPhone 13 Pro'] }, grep: /@small/ },
  ],
})
