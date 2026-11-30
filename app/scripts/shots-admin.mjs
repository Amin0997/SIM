/**
 * Снимки админки для ревью: 1440 (desktop) и 390 (mobile).
 * Запуск: node scripts/shots-admin.mjs [baseUrl]
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5180';
const OUT = 'screenshots/api';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];

async function openAdmin(viewport) {
  const context = await browser.newContext({ viewport, locale: 'ru-RU', deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  // Логин: токен в localStorage, пароль admin.
  const login = await page.request.post(`${BASE}/api/auth/login`, { data: { password: 'admin' } });
  const { token } = await login.json();
  await page.addInitScript((value) => {
    window.localStorage.setItem('megaton:token', value);
  }, token);
  await page.goto(`${BASE}/admin`);
  await page.getByRole('heading', { name: 'Обзор' }).waitFor({ timeout: 30_000 });
  return { context, page };
}

const routes = [
  ['admin-dashboard', '/admin'],
  ['admin-numbers', '/admin/numbers'],
  ['admin-number-editor', '/admin/numbers/new'],
  ['admin-tariffs', '/admin/tariffs'],
  ['admin-orders', '/admin/orders'],
  ['admin-settings', '/admin/settings'],
];

for (const [size, viewport] of [
  ['1440', { width: 1440, height: 900 }],
  ['390', { width: 390, height: 844 }],
]) {
  const { context, page } = await openAdmin(viewport);
  for (const [name, path] of routes) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    // Закрываем тосты, чтобы не перекрывали контент на снимке.
    await page.evaluate(() => {
      document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove());
    });
    await page.waitForTimeout(200);
    const file = `${OUT}/${name}-${size}.png`;
    await page.screenshot({ path: file, fullPage: true });
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    const overflow = metrics.scrollWidth > metrics.clientWidth + 1;
    console.log(`${file} ${overflow ? `⚠ OVERFLOW ${JSON.stringify(metrics)}` : 'ok'}`);
  }
  await context.close();
}

await browser.close();
if (errors.length > 0) {
  console.log('CONSOLE ERRORS:', errors.slice(0, 10).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Снимки готовы, ошибок в консоли нет.');
}
