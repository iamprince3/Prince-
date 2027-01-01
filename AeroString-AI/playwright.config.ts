import { defineConfig } from '@playwright/test'
const prod = !!process.env.PRODUCTION
const baseURL = 'http://127.0.0.1:' + (prod ? '4173' : '5173')
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  testIgnore: prod ? ['**/dsp.spec.ts', '**/bench.spec.ts'] : [],
  use: {
    browserName: process.env.FIREFOX ? 'firefox' : 'chromium',
    baseURL,
    launchOptions: process.env.FIREFOX
      ? {}
      : { executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: prod ? 'node serve.mjs' : 'npm run dev -- --host 127.0.0.1 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  timeout: 45000,
})
