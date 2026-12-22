import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e', timeout: 240_000, workers: 1,
  use: { baseURL: 'http://localhost:4173', launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {} },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: true }
})
