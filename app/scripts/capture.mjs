import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:5173';
const OUT = 'screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });

const errors = [];

async function shot(name, viewport, action) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[${name}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[${name}] pageerror: ${err.message}`));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  if (action) await action(page);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasHorizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
  }));
  console.log(name, JSON.stringify(metrics));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  await context.close();
}

await shot('desktop-home-1440', { width: 1440, height: 1000 });

await shot('mobile-home-390', { width: 390, height: 844 });

await shot('mobile-cart-390', { width: 390, height: 844 }, async (page) => {
  await page.getByRole('button', { name: /Корзина/ }).last().click();
  await page.waitForTimeout(450);
});

await shot('mobile-numbers-390', { width: 390, height: 844 }, async (page) => {
  await page.getByRole('link', { name: 'Номера', exact: true }).last().click();
  await page.waitForTimeout(700);
});

await shot('desktop-cart-1440', { width: 1440, height: 1000 }, async (page) => {
  await page.getByRole('button', { name: /Корзина/ }).first().click();
  await page.waitForTimeout(450);
});

await browser.close();

if (errors.length) {
  console.log('CONSOLE ERRORS:');
  for (const e of errors) console.log(e);
  process.exitCode = 1;
} else {
  console.log('No console errors.');
}
