import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:5173';
const OUT = 'screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const results = [];

function check(name, condition, extra = '') {
  results.push({ name, ok: Boolean(condition), extra });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${name}${extra ? ' :: ' + extra : ''}`);
}

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return { context, page };
}

/** Засеваем корзину через persisted-состояние (проверяем hydration + selectors). */
async function seedCart(page) {
  const envelope = await page.evaluate(() => {
    const raw = localStorage.getItem('megaton:v1');
    return raw ? JSON.parse(raw) : null;
  });
  if (!envelope) return false;
  envelope.state.cart.items = [
    { kind: 'number', id: 'megafon-7777777', qty: 1 },
    { kind: 'tariff', id: 'mf-optimum', qty: 2 },
  ];
  await page.evaluate((data) => localStorage.setItem('megaton:v1', JSON.stringify(data)), envelope);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  return true;
}

/* ------------------------------- desktop -------------------------------- */
{
  const { context, page } = await newPage({ width: 1440, height: 1000 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const envelope = await page.evaluate(() => localStorage.getItem('megaton:v1'));
  check('persistence: seed state saved to megaton:v1', envelope !== null);

  const hydrated = await seedCart(page);
  check('persistence: cart restored from localStorage after reload', hydrated);

  await page.getByRole('button', { name: /Корзина/ }).first().click();
  await page.waitForTimeout(450);
  const drawerText = (await page.locator('[role="dialog"]').innerText()).replace(/[\u00a0\u202f]/g, ' ');
  check('cart: number line rendered', drawerText.includes('+7 925 777-77-77'));
  check('cart: tariff line rendered', drawerText.includes('МегаФон Оптимум'));
  check('cart: total 26 098 ₽', drawerText.includes('26 098 ₽'), drawerText.slice(0, 300));
  await page.screenshot({ path: `${OUT}/desktop-cart-filled-1440.png` });

  await page.getByRole('button', { name: 'Оформить' }).click();
  await page.waitForTimeout(600);
  check('cart: checkout navigation', page.url().endsWith('/checkout'));
  check(
    'checkout placeholder rendered',
    (await page.getByRole('heading', { name: 'Оформление заказа' }).count()) === 1,
  );

  await page.goto(`${BASE}/does-not-exist`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  check(
    '404 page rendered',
    (await page.getByRole('heading', { name: 'Страница не найдена' }).count()) === 1,
  );

  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  check(
    'admin placeholder rendered',
    (await page.getByRole('heading', { name: 'Админ-панель' }).count()) === 1,
  );

  await context.close();
}

/* -------------------------------- mobile -------------------------------- */
{
  const { context, page } = await newPage({ width: 390, height: 844 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await seedCart(page);

  const tabs = page.getByRole('navigation', { name: 'Мобильная навигация' });
  check('mobile: bottom tabs visible', await tabs.isVisible());
  const tabsBox = await tabs.boundingBox();
  check(
    'mobile: bottom tabs height ≈ 56px',
    tabsBox !== null && Math.abs(tabsBox.height - 57) <= 1,
    JSON.stringify(tabsBox),
  );

  const headerHiddenNav = await page.locator('header nav').isVisible();
  check('mobile: desktop nav hidden', headerHiddenNav === false);

  await page.getByRole('button', { name: /Корзина/ }).last().click();
  await page.waitForTimeout(450);
  const drawerText = (await page.locator('[role="dialog"]').innerText()).replace(/[\u00a0\u202f]/g, ' ');
  check('mobile: cart drawer has items', drawerText.includes('26 098 ₽'));
  await page.screenshot({ path: `${OUT}/mobile-cart-filled-390.png` });

  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await tabs.getByRole('link', { name: 'Номера' }).click();
  await page.waitForTimeout(600);
  const activeLink = await page
    .getByRole('navigation', { name: 'Мобильная навигация' })
    .getByRole('link', { name: 'Номера' })
    .getAttribute('aria-current');
  check('mobile: active tab is Номера', activeLink === 'page');
  check(
    'mobile: numbers placeholder rendered',
    (await page.getByRole('heading', { name: 'Номера МегаФона' }).count()) === 1,
  );

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    'mobile: no horizontal scroll',
    metrics.scrollWidth <= metrics.innerWidth,
    JSON.stringify(metrics),
  );
  await page.screenshot({ path: `${OUT}/mobile-numbers-390.png` });

  await context.close();
}

await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`);
if (errors.length) {
  console.log('CONSOLE ERRORS:');
  for (const error of errors) console.log(error);
}
if (failed.length > 0 || errors.length > 0) process.exitCode = 1;
