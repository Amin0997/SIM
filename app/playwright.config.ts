import { defineConfig } from '@playwright/test';

/**
 * Playwright E2E для MegaTon.
 * Используем установленный Chrome через `channel: 'chrome'` — браузеры не скачиваем.
 * Dev-сервер поднимается автоматически на 5180 (или переиспользуется уже запущенный).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: false,
  retries: 1,
  workers: 3,
  timeout: 45_000,
  expect: {
    timeout: 8_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5180',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'ru-RU',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile',
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'npm run dev -- --port 5180 --strictPort',
    url: 'http://localhost:5180',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
