import { defineConfig } from '@playwright/test'
const live = process.env.MING_LIVE === '1'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 2,
  timeout: 45000,
  use: {
    baseURL: live ? 'https://tanglaoshi-gith.github.io/ming/' : 'http://127.0.0.1:4189/ming/',
    screenshot: 'only-on-failure',
    actionTimeout: 7000,
  },
  webServer: live
    ? undefined
    : {
        command:
          'npm run preview -- --base /ming/ --port 4189 --host 127.0.0.1 --strictPort --bypass-lock',
        url: 'http://127.0.0.1:4189/ming/',
      },
  projects: [
    {
      name: 'desktop',
      use: { browserName: 'chromium', channel: 'chrome', viewport: { width: 1360, height: 940 } },
    },
    {
      name: 'mobile',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
})
