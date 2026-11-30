import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * Скриншоты до/после UI-полировки MegaTon.
 *
 * Запуск: node scripts/polish-shots.mjs before|after
 * Требует dev-сервер на http://localhost:5173 и API на 4001 (vite проксирует /api).
 *
 * Пишет:
 *  screenshots/polish/<phase>/1440/*.png, 390/*.png — страницы
 *  screenshots/polish/<phase>/states/*.png           — состояния (свитчи, hover, фокус,
 *                                                      фильтры, «Показать ещё», подбор,
 *                                                      способ связи, корзина, детали)
 *  screenshots/polish/<phase>/metrics.json           — переполнения/ошибки консоли
 */
const BASE = process.env.POLISH_BASE ?? 'http://localhost:5173';
const phase = process.argv[2] === 'after' ? 'after' : 'before';
const ROOT = `screenshots/polish/${phase}`;
mkdirSync(`${ROOT}/states`, { recursive: true });
for (const dir of ['1440', '390', '1024']) mkdirSync(`${ROOT}/${dir}`, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const metrics = [];

async function scrollWarm(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.round(window.innerHeight * 0.7);
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
}

async function newPage(viewport, errors) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return { context, page };
}

/** Скриншот области вокруг элемента (без артефактов sticky-элементов у element.screenshot). */
async function clipShot(page, locator, path, pad = 10) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(250);
  const box = await locator.boundingBox();
  if (!box) {
    await page.screenshot({ path });
    return;
  }
  const x = Math.max(0, Math.round(box.x - pad));
  const y = Math.max(0, Math.round(box.y - pad));
  const width = Math.min(page.viewportSize().width - x, Math.round(box.width + pad * 2));
  const height = Math.min(page.viewportSize().height - y, Math.round(box.height + pad * 2));
  await page.screenshot({ path, clip: { x, y, width, height } });
}

/* ------------------------------- 1440: страницы ------------------------------ */
{
  const errors = [];
  const { context, page } = await newPage({ width: 1440, height: 900 }, errors);
  for (const [name, path] of [
    ['home', '/'],
    ['numbers', '/numbers'],
    ['tariffs', '/tariffs'],
    ['how', '/how'],
    ['faq', '/faq'],
    ['notfound', '/unknown-page'],
  ]) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await scrollWarm(page);
    await page.screenshot({ path: `${ROOT}/1440/${name}.png`, fullPage: true });
    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    metrics.push({ phase, page: name, viewport: '1440', ...m, errors: [...errors] });
  }
  await context.close();
}

/* -------------------------------- 390: страницы ------------------------------ */
{
  const errors = [];
  const { context, page } = await newPage({ width: 390, height: 844 }, errors);
  for (const [name, path] of [
    ['home', '/'],
    ['numbers', '/numbers'],
    ['tariffs', '/tariffs'],
    ['how', '/how'],
    ['faq', '/faq'],
  ]) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await scrollWarm(page);
    await page.screenshot({ path: `${ROOT}/390/${name}.png`, fullPage: true });
    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    metrics.push({ phase, page: name, viewport: '390', ...m, errors: [...errors] });
  }
  await context.close();
}

/* ---------------------------- состояния: /numbers ---------------------------- */
{
  const errors = [];
  const { context, page } = await newPage({ width: 1440, height: 900 }, errors);
  await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  // Свитч «Только со скидкой»: выкл/вкл крупно.
  const switchRow = page.locator('#discount-only').locator('xpath=..');
  await switchRow.scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await switchRow.screenshot({ path: `${ROOT}/states/switch-off.png` });
  await page.locator('#discount-only').focus();
  await page.waitForTimeout(300);
  await switchRow.screenshot({ path: `${ROOT}/states/switch-focus.png` });
  await page.locator('#discount-only').click();
  await page.waitForTimeout(500);
  await switchRow.screenshot({ path: `${ROOT}/states/switch-on.png` });
  await page.locator('#discount-only').click();
  await page.waitForTimeout(400);

  // Фокус инпута поиска + активные фильтры/«Сбросить» (clip, а не element screenshot).
  await page.evaluate(() => window.scrollTo(0, 260));
  await page.locator('#numbers-search').focus();
  await page.waitForTimeout(400);
  await clipShot(page, page.locator('aside').first(), `${ROOT}/states/input-focus.png`, 6);

  await page.locator('#numbers-search').fill('77');
  await page.locator('#discount-only').click();
  await page.waitForTimeout(500);
  await clipShot(page, page.locator('aside').first(), `${ROOT}/states/filters-active.png`, 6);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${ROOT}/states/filters-active-page.png` });

  // Сброс фильтров.
  await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
  await page.waitForTimeout(500);
  await clipShot(page, page.locator('aside').first(), `${ROOT}/states/filters-reset.png`, 6);

  // Hover карточки номера.
  const firstCard = page.locator('[role="article"]').first();
  await firstCard.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await firstCard.hover();
  await page.waitForTimeout(450);
  const hoverBox = await firstCard.boundingBox();
  if (hoverBox) {
    await page.screenshot({
      path: `${ROOT}/states/card-hover.png`,
      clip: {
        x: Math.max(0, hoverBox.x - 16),
        y: Math.max(0, hoverBox.y - 16),
        width: hoverBox.width + 32,
        height: hoverBox.height + 32,
      },
    });
  }

  // «Показать ещё»: до и после.
  const more = page.getByRole('button', { name: /Показать ещё/ });
  if (await more.count()) {
    const cardsBefore = await page.locator('[role="article"]').count();
    await clipShot(page, more, `${ROOT}/states/show-more-before.png`, 20);
    await more.click();
    await page.waitForTimeout(700);
    const cardsAfter = await page.locator('[role="article"]').count();
    await page.locator('[role="article"]').last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${ROOT}/states/show-more-after.png` });
    metrics.push({
      phase,
      page: 'show-more',
      viewport: '1440',
      cardsBefore,
      cardsAfter,
      moreButtonAfter: await page.getByRole('button', { name: /Показать ещё/ }).count(),
      errors: [...errors],
    });
  }

  // Drawer «корзина» и подробности номера.
  await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /^Добавить номер .* в корзину/ }).first().click();
  await page.waitForTimeout(400);
  await page.locator('header').getByRole('button', { name: /Корзина/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${ROOT}/states/cart-drawer.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /^Подробнее о номере/ }).first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${ROOT}/states/number-sheet.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /^Подробнее о тарифе/ }).first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${ROOT}/states/tariff-sheet.png` });
  await context.close();
}

/* -------------------- состояния: главная, подбор номера ---------------------- */
for (const [viewportName, viewport] of [
  ['1440', { width: 1440, height: 900 }],
  ['390', { width: 390, height: 844 }],
]) {
  const errors = [];
  const { context, page } = await newPage(viewport, errors);
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const finder = page.locator('#finder');
  await finder.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const otpInputs = finder.locator('input[aria-label^="Цифра"]');
  await otpInputs.nth(0).fill('7');
  await otpInputs.nth(1).fill('7');
  await page.waitForTimeout(500);
  // Для «до» (кнопка внизу) и «после» (справа от ячеек) — один и тот же кадр.
  await clipShot(page, finder, `${ROOT}/states/finder-reset-${viewportName}.png`, 0);
  await context.close();
}

/* ------------------------------ checkout: заказ ------------------------------ */
async function fillCheckout(page) {
  await page.locator('#checkout-name').fill('Иван');
  await page.locator('#checkout-phone').fill('9991234567');
  await page.locator('#checkout-email').fill('ivan@example.com');
  await page.locator('#checkout-city').click();
  await page.getByRole('option', { name: 'Москва', exact: true }).click();
}

async function addItemsAndGoCheckout(page) {
  await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /^Добавить номер .* в корзину/ }).first().click();
  await page.waitForTimeout(400);
  await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /^Добавить тариф .* в корзину/ }).first().click();
  await page.waitForTimeout(400);
  await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
}

for (const [viewportName, viewport] of [
  ['1440', { width: 1440, height: 900 }],
  ['390', { width: 390, height: 844 }],
]) {
  const errors = [];
  const { context, page } = await newPage(viewport, errors);
  await addItemsAndGoCheckout(page);
  await fillCheckout(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${ROOT}/${viewportName}/checkout.png`, fullPage: true });

  const contactsCard = page.locator('form > div > div').nth(0);
  const preferredCard = page.locator('form > div > div').nth(1);
  await clipShot(page, contactsCard, `${ROOT}/states/checkout-contacts-${viewportName}.png`, 4);
  await clipShot(page, preferredCard, `${ROOT}/states/checkout-preferred-${viewportName}.png`, 4);
  // Состояние с выбранным Telegram.
  await page
    .getByRole('radiogroup', { name: 'Предпочитаемый способ связи' })
    .locator('label')
    .filter({ hasText: 'Telegram' })
    .click();
  await page.waitForTimeout(350);
  await clipShot(page, preferredCard, `${ROOT}/states/checkout-preferred-selected-${viewportName}.png`, 4);
  metrics.push({ phase, page: 'checkout', viewport: viewportName, errors: [...errors] });
  await context.close();
}

/* ------------------------------ админка (общая) ------------------------------ */
{
  const errors = [];
  const { context, page } = await newPage({ width: 1440, height: 900 }, errors);
  try {
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    const password = page.locator('#admin-password');
    if (await password.count()) {
      await password.fill('admin');
      await page.getByRole('button', { name: 'Войти' }).click();
      await page.waitForTimeout(1400);
    }
    for (const [name, path] of [
      ['dashboard', '/admin'],
      ['numbers', '/admin/numbers'],
      ['orders', '/admin/orders'],
    ]) {
      await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${ROOT}/states/admin-${name}.png`, fullPage: true });
    }
    // Крупный план свитчей «Активность» в списке номеров.
    await page.goto(`${BASE}/admin/numbers`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const sw = page.locator('[role="switch"]').first();
    if (await sw.count()) {
      await clipShot(page, sw, `${ROOT}/states/admin-switch-closeup.png`, 24);
    }
    metrics.push({ phase, page: 'admin', viewport: '1440', errors: [...errors] });
  } catch (error) {
    metrics.push({ phase, page: 'admin', viewport: '1440', skipped: String(error), errors: [...errors] });
  }
  await context.close();
}

await browser.close();
writeFileSync(`${ROOT}/metrics.json`, JSON.stringify(metrics, null, 2));
console.log(`OK: ${ROOT}`);
for (const row of metrics) {
  const problems = [];
  if (row.scrollWidth && row.scrollWidth > row.clientWidth + 1) problems.push(`overflow ${row.scrollWidth}/${row.clientWidth}`);
  if (row.errors && row.errors.length) problems.push(`console: ${row.errors.length}`);
  if (problems.length) console.log(`${row.viewport} ${row.page}: ${problems.join(' | ')}`);
}
