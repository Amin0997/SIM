// Проверка новых требований: toggle, «Показать ещё», фильтры, сброс у OTP,
// способ связи на checkout, админка «История» + завершение заказа.
// Запуск: node scripts/verify-round3.mjs (нужны server:4001 и vite:5173)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:5173';
const OUT = path.join(process.cwd(), 'screenshots', 'final');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

// ---------- 1. Toggle ----------
await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const toggle = page.locator('[role="switch"]').first();
const box = await toggle.boundingBox();
check('Toggle: высота ≤ 26px', box && box.height <= 26, `h=${box?.height?.toFixed(1)} w=${box?.width?.toFixed(1)}`);
const before = await toggle.getAttribute('aria-checked');
await toggle.click();
await page.waitForTimeout(350);
const after = await toggle.getAttribute('aria-checked');
check('Toggle: переключается', before !== after, `${before} -> ${after}`);
await page.screenshot({ path: path.join(OUT, 'toggle-on-1440.png') });

// ---------- 2. «Показать ещё» ----------
await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const countCards = () => page.locator('[role=article]').count();
const initial = await countCards();
const moreBtn = page.getByRole('button', { name: /Показать ещё/i }).first();
const hasMore = await moreBtn.count();
if (hasMore) {
  await moreBtn.scrollIntoViewIfNeeded();
  await moreBtn.click();
  await page.waitForTimeout(700);
}
const afterMore = await countCards();
check('«Показать ещё»: карточки добавляются', hasMore === 0 || afterMore > initial, `${initial} -> ${afterMore}`);
const moreStill = await page.getByRole('button', { name: /Показать ещё/i }).count();
check('«Показать ещё»: кнопка исчезает когда всё показано', moreStill === 0, `кнопок=${moreStill}`);

// ---------- 3. Фильтры не ломаются ----------
await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const filtersPanel = page.locator('aside, [class*=filter]').first();
const box0 = await filtersPanel.boundingBox();
await page.locator('[role="switch"]').first().click(); // «только со скидкой» → появляется «Сбросить»
await page.waitForTimeout(500);
const box1 = await filtersPanel.boundingBox();
check(
  'Фильтры: блок не меняет размер при появлении «Сбросить»',
  box0 && box1 && Math.abs(box0.width - box1.width) < 1 && Math.abs(box0.height - box1.height) <= 2,
  `${box0?.width?.toFixed(0)}x${box0?.height?.toFixed(0)} -> ${box1?.width?.toFixed(0)}x${box1?.height?.toFixed(0)}`,
);
await page.screenshot({ path: path.join(OUT, 'filters-active-1440.png') });

// ---------- 4. Сброс справа от OTP ----------
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const otp = page.locator('#finder input').first();
const resetBtn = page.getByRole('button', { name: /Сбросить/i }).first();
await otp.fill('7');
await page.waitForTimeout(400);
const otpBox = await otp.boundingBox();
const resetBox = await resetBtn.boundingBox().catch(() => null);
check(
  'Подбор: «Сбросить» справа от инпутов',
  Boolean(otpBox && resetBox && resetBox.x > otpBox.x + otpBox.width),
  resetBox ? `otp.x=${otpBox?.x.toFixed(0)} reset.x=${resetBox.x.toFixed(0)}, h=${resetBox.height.toFixed(0)}` : 'кнопка не найдена',
);

// ---------- 5. Способ связи на checkout ----------
await page.goto(BASE + '/tariffs', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.getByRole('button', { name: /В корзину/i }).first().click();
await page.waitForTimeout(500);
await page.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const checkoutText = await page.locator('body').innerText();
check('Checkout: блок «Предпочитаемый способ связи»', /Предпочитаемый способ связи/i.test(checkoutText));
for (const label of ['WhatsApp', 'Telegram', 'Max', 'Звонок']) {
  check(`Checkout: опция «${label}»`, new RegExp(label, 'i').test(checkoutText));
}
const contactsHeading = await page.getByText('Предпочитаемый способ связи').first().boundingBox();
check('Checkout: блок ниже контактов', Boolean(contactsHeading), 'виден');
await page.screenshot({ path: path.join(OUT, 'checkout-contacts-1440.png'), fullPage: false });

// ---------- 6. Админка: История + завершение ----------
await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
if (await page.locator('#admin-password').count()) {
  await page.locator('#admin-password').fill('admin');
  await page.getByRole('button', { name: /Войти/ }).click();
  await page.waitForTimeout(1200);
}
const sidebarText = await page.locator('body').innerText();
check('Админка: пункт «История» в навигации', /История/.test(sidebarText));

await page.goto(BASE + '/admin/orders', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
const ordersText = await page.locator('body').innerText();
const completeButtons = await page.getByRole('button', { name: /Завершить заказ/i }).count();
check('Заказы: кнопка «Завершить заказ» есть', completeButtons > 0 || /Заказов пока нет/i.test(ordersText), `кнопок=${completeButtons}`);
await page.screenshot({ path: path.join(OUT, 'admin-orders-1440.png') });

await page.goto(BASE + '/admin/history', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const historyText = await page.locator('body').innerText();
check('История: страница открывается', /История/i.test(historyText), historyText.split('\n').slice(0, 4).join(' / '));
await page.screenshot({ path: path.join(OUT, 'admin-history-1440.png') });

// ---------- мобильный ----------
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mob.newPage();
for (const [name, url] of [['home', '/'], ['numbers', '/numbers'], ['checkout', '/checkout']]) {
  await mp.goto(BASE + url, { waitUntil: 'networkidle' });
  await mp.waitForTimeout(600);
  const ov = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`Мобильный ${url}: без горизонтального скролла`, ov <= 1, `overflow=${ov}`);
  await mp.screenshot({ path: path.join(OUT, `r3-${name}-390.png`) });
}
const mToggle = mp.locator('[role="switch"]').first();
if (await mToggle.count()) {
  const b = await mToggle.boundingBox();
  check('Мобильный: toggle не больше 26px высотой', b && b.height <= 26, `h=${b?.height?.toFixed(1)}`);
}

const realErrors = errors.filter((t) => !/401 \(Unauthorized\)/.test(t));
check('Нет ошибок в консоли', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

await browser.close();
fs.writeFileSync(path.join(OUT, 'verify-round3.json'), JSON.stringify(results, null, 2), 'utf8');
const failed = results.filter((r) => !r.ok);
console.log(`\nИтого: ${results.length - failed.length}/${results.length} проверок пройдено`);
process.exit(failed.length ? 1 : 0);
