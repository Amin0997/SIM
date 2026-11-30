import { defineConfig } from '@playwright/test';

/**
 * Конфиг для локального прогона e2e против уже запущенного dev-сервера на 5173
 * (основной playwright.config.ts поднимает свой сервер на 5180 и конфликтует
 * с vite command-lock, если dev уже занят).
 *
 * Запуск: npx playwright test e2e/numbers.spec.ts --config scripts/playwright.polish.config.ts
 */
export default defineConfig({
  testDir: '../e2e',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'ru-RU',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'desktop', use: { viewport: { width: 1440, height: 900 } } }],
});
