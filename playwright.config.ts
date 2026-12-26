import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 180000,
  use: {
    baseURL: process.env.BASE || 'http://127.0.0.1:4173',
    channel: 'chrome',
    viewport: { width: 1366, height: 768 },
    screenshot: 'only-on-failure',
  },
  expect: { timeout: 15000 },
})
