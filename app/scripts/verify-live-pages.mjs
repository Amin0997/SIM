// Проверка живого деплоя на GitHub Pages + Supabase (прод).
// Запуск: node scripts/verify-live-pages.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://amin0997.github.io/SIM';
const ADMIN_PASSWORD = 'megaton';
const OUT = path.join(process.cwd(), 'screenshots', 'live-pages');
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

// 1. Главная
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
check('Главная: заголовок MegaTon', /MegaTon/i.test(await page.title()), await page.title());
const homeText = await page.locator('body').innerText();
check('Главная: номера загружены из Supabase', /\+7\s?\(?9\d\d\)?/.test(homeText));
const apiCalls = [];
page.on('request', (r) => {
  if (r.url().includes('supabase.co')) apiCalls.push(r.url().split('?')[0]);
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
check('Запросы идут в Supabase REST', apiCalls.some((u) => u.includes('/rest/v1/numbers')), apiCalls.slice(0, 2).join(' | '));
await page.screenshot({ path: path.join(OUT, 'home-1440.png') });

// 2. Прямая ссылка на внутреннюю страницу (SPA fallback через 404.html)
await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
const cards = await page.locator('[role=article]').count();
const numbersTitle = await page.locator('h1').first().innerText();
check('SPA-роут /numbers работает по прямой ссылке', /Номера/i.test(numbersTitle), numbersTitle);
check('/numbers: карточки с сервера', cards >= 12, `карточек=${cards}`);
await page.screenshot({ path: path.join(OUT, 'numbers-1440.png') });

// 3. Фильтры и «Показать ещё»
const moreBtn = page.locator('[data-testid="show-more-numbers"]');
if (await moreBtn.count()) {
  await moreBtn.scrollIntoViewIfNeeded();
  await moreBtn.click();
  await page.waitForTimeout(1200);
}
const afterMore = await page.locator('[role=article]').count();
check('«Показать ещё»: карточки добавились', afterMore > cards, `${cards} -> ${afterMore}`);

// 4. Админка: вход через Supabase Auth
await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
await page.locator('#admin-password').fill(ADMIN_PASSWORD);
await page.getByRole('button', { name: /Войти/ }).click();
await page.waitForTimeout(3000);
const dash = await page.locator('body').innerText();
check('Админка: вход через Supabase Auth', /Обзор/.test(dash), dash.split('\n').slice(0, 4).join(' / '));
check('Админка: счётчики из базы', /24/.test(dash));
await page.screenshot({ path: path.join(OUT, 'admin-dashboard-1440.png') });

// 5. История заказов доступна
await page.goto(BASE + '/admin/history', { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
check('Админка: страница «История» открывается', /История/i.test(await page.locator('body').innerText()));

// 6. Мобильная главная
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mob.newPage();
await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
await mp.waitForTimeout(2000);
const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
check('Мобильный: без горизонтального скролла', overflow <= 1, `overflow=${overflow}`);
const tabs = await mp.locator('nav[aria-label="Мобильная навигация"] a, nav[aria-label="Мобильная навигация"] button').count();
check('Мобильный: 5 нижних табов', tabs === 5, `табов=${tabs}`);
await mp.screenshot({ path: path.join(OUT, 'home-390.png') });

// GitHub Pages отдаёт 404-статус для прямых ссылок на SPA-роуты (это штатный fallback через 404.html),
// сам документ при этом рендерится корректно — такие сообщения не считаем ошибкой.
const realErrors = errors.filter(
  (t) => !/401 \(Unauthorized\)/.test(t) && !/Failed to load resource: the server responded with a status of 404/.test(t),
);
check('Нет ошибок в консоли', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

await browser.close();
fs.writeFileSync(path.join(OUT, 'verify-live.json'), JSON.stringify(results, null, 2), 'utf8');
const failed = results.filter((r) => !r.ok);
console.log(`\nИтого: ${results.length - failed.length}/${results.length}`);
process.exit(failed.length ? 1 : 0);

