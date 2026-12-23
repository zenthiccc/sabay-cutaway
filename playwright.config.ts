import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 6, timeout: 40_000, reporter: 'line',
  use: { baseURL: 'http://localhost:4199', actionTimeout: 8000 },
  webServer: { command: 'npx vite preview --port 4199 --strictPort', url: 'http://localhost:4199', reuseExistingServer: true },
  projects: [
    { name: 'chrome', grepInvert: /@small/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'safari', grepInvert: /@small|@chrome/, use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', use: { ...devices['iPhone 13 Pro'] }, grep: /@small/ },
  ],
})
