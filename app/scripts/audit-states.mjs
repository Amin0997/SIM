import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Состояния UI для аудита + замер CLS (layout shift) при холодной загрузке.
 * Запуск: node scripts/audit-states.mjs  (dev-сервер на 5180 запущен)
 */
const BASE = 'http://localhost:5180';
const OUT = 'screenshots/audit/states';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });

/* ---------------------------------- CLS ---------------------------------- */
const CLS_PAGES = ['/', '/numbers', '/tariffs', '/how', '/faq', '/admin'];
for (const viewport of [
  { name: '1440', width: 1440, height: 900 },
  { name: '390', width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  for (const path of CLS_PAGES) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const cls = await page.evaluate(() => window.__cls);
    console.log(`CLS ${viewport.name} ${path}: ${Number(cls).toFixed(4)}`);
  }
  await context.close();
}

/* ------------------------------- состояния -------------------------------- */
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await desktop.newPage();
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.removeItem('megaton:v1'));
await page.reload({ waitUntil: 'networkidle' });

// hover карточки
await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const card = page.getByRole('button', { name: /^Подробнее о номере/ }).first();
await card.locator('xpath=ancestor::div[contains(@class, "group")][1]').scrollIntoViewIfNeeded();
await card.hover();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/hover-number-card-1440.png` });

// фокус с клавиатуры
await page.keyboard.press('Tab');
await page.screenshot({ path: `${OUT}/keyboard-focus-1440.png` });

// sheet номера
await card.click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/number-sheet-1440.png` });
await page.keyboard.press('Escape');

// корзина с товаром + sheet
await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Добавить тариф МегаФон Лайт в корзину' }).click();
await page.locator('header').getByRole('button', { name: /Корзина/ }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/cart-filled-1440.png` });
await page.keyboard.press('Escape');

// disabled «Далее» в квизе
await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
await page.locator('#quiz').scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/quiz-disabled-1440.png` });

// валидация checkout
await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await page.locator('#numbers-search').fill('9999');
await page.getByRole('button', { name: /^Добавить номер/ }).first().click();
await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Оформить заказ' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/checkout-validation-1440.png`, fullPage: true });
await desktop.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await mobilePage.evaluate(() => localStorage.removeItem('megaton:v1'));
await mobilePage.reload({ waitUntil: 'networkidle' });
await mobilePage.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await mobilePage.waitForTimeout(400);
await mobilePage.screenshot({ path: `${OUT}/mobile-numbers-top-390.png` });
await mobilePage.getByRole('navigation', { name: 'Мобильная навигация' }).getByRole('button').click();
await mobilePage.waitForTimeout(400);
await mobilePage.screenshot({ path: `${OUT}/mobile-cart-empty-390.png` });
await mobile.close();

await browser.close();
