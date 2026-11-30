// Финальная проверка интеграции: API ↔ витрина ↔ админка + скриншоты.
// Запуск: node scripts/verify-final.mjs   (нужны запущенные server:4001 и vite:5173)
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
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
page.on('pageerror', (e) => consoleErrors.push(String(e)));

// ---------- витрина ----------
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
const cards = await page.locator('[role=article]').count();
check('Главная: карточки номеров отрисованы из API', cards >= 8, `карточек=${cards}`);
await page.screenshot({ path: path.join(OUT, 'home-1440.png'), fullPage: false });

await page.locator('#finder-query').fill('777');
await page.waitForTimeout(500);
const found = await page.locator('#finder').innerText();
check('Главная: поиск «777» даёт результаты', /Найдено\s+2\s+номер/.test(found), found.split('\n').find((l) => /Найдено/.test(l)) || '');
await page.fill('#finder-query', '');

const homeText = await page.locator('body').innerText();
check('Главная: нет «По популярности»', !/По популярности/.test(homeText));
check('Главная: нет «свободных номеров»', !/свободных номеров/i.test(homeText));

await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
const numbersText = await page.locator('body').innerText();
const numbersCount = await page.locator('[role=article]').count();
check('/numbers: каталог загружен', numbersCount >= 12, `карточек=${numbersCount}`);
check('/numbers: нет фильтра «Формат получения»', !/Формат получения/i.test(numbersText));
check('/numbers: нет «По популярности»', !/По популярности/.test(numbersText));
const sortOptions = await page.locator('select, [role="combobox"]').first().innerText().catch(() => '');
check('/numbers: сортировка без популярности', !/популярн/i.test(sortOptions), sortOptions.replace(/\n/g, ' | ').slice(0, 120));
await page.screenshot({ path: path.join(OUT, 'numbers-1440.png'), fullPage: false });

await page.goto(BASE + '/tariffs', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
const tariffCards = await page.getByRole('article').count();
check('/tariffs: тарифы из API', tariffCards >= 6, `карточек=${tariffCards}`);
const tariffsText = await page.locator('body').innerText();
check('/tariffs: нет «По популярности»', !/По популярности/.test(tariffsText));
check('/tariffs: нет «Форматы»', !/Форматы?\b/.test(tariffsText));
await page.screenshot({ path: path.join(OUT, 'tariffs-1440.png'), fullPage: false });

// ---------- админка ----------
await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
const adminText0 = await page.locator('body').innerText();
check('Админка: экран входа', /Вход в админ/i.test(adminText0));
await page.locator('#admin-password').fill('wrong');
await page.getByRole('button', { name: /Войти/ }).click();
await page.waitForTimeout(700);
check('Админка: неверный пароль отклонён', /Неверный пароль|неверн/i.test(await page.locator('body').innerText()));
await page.locator('#admin-password').fill('admin');
await page.getByRole('button', { name: /Войти/ }).click();
await page.waitForTimeout(1200);
const dashText = await page.locator('body').innerText();
check('Админка: вход выполнен (дашборд)', /Обзор/.test(dashText), dashText.split('\n').slice(0, 3).join(' / '));
check('Админка: нет «Быстрые действия»', !/Быстрые действия/.test(dashText));
check('Админка: нет «Как хранятся данные»', !/Как хранятся данные/.test(dashText));
await page.screenshot({ path: path.join(OUT, 'admin-dashboard-1440.png'), fullPage: false });

await page.goto(BASE + '/admin/numbers/new', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const editorText = await page.locator('body').innerText();
check('Админка: нет «Оформление карточки»', !/Оформление карточки/i.test(editorText));
check('Админка: нет поля «Формат»', !/^\s*Формат\s*$/m.test(editorText));
check('Админка: нет «Сброс демо-данных» в редакторе', !/Сброс демо-данных/.test(editorText));
await page.screenshot({ path: path.join(OUT, 'admin-number-editor-1440.png'), fullPage: false });

// создаём номер со скидкой 20%
const uniq = String(Date.now()).slice(-7);
await page.locator('input[name="number"], #number').first().fill(`+7 (999) 123-${uniq.slice(0, 2)}-${uniq.slice(2, 4)}`);
await page.locator('input[name="basePrice"]').first().fill('5000');
await page.locator('input[name="discountPercent"]').first().fill('20');
await page.getByRole('button', { name: /Сохранить|Добавить номер/i }).first().click();
await page.waitForTimeout(1500);
check('Админка: номер создан через API', !page.url().includes('/new'), page.url());

await page.goto(BASE + '/numbers', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const afterCreate = await page.locator('body').innerText();
check('Витрина: новый номер со скидкой −20% появился', /−20%|20%/.test(afterCreate));
const discountText = await page.locator('[role=article]').filter({ hasText: '4 000' }).count();
check('Витрина: цена 4 000 ₽ (5000 − 20%)', discountText > 0, `карточек с 4 000 ₽=${discountText}`);

// сервер действительно сохраняет
const db = JSON.parse(fs.readFileSync('../server/data/db.json', 'utf8'));
const saved = db.numbers.find((n) => n.discountPercent === 20 && n.basePrice === 5000);
check('Бэкенд: номер записан в db.json', Boolean(saved), saved ? saved.number : 'не найден');

// удаляем созданный номер через API, чтобы вернуть демо-данные
if (saved) {
  const login = await (
    await fetch('http://localhost:4001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'admin' }),
    })
  ).json();
  const del = await fetch('http://localhost:4001/api/numbers/' + saved.id, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer ' + login.token },
  });
  check('Бэкенд: номер удалён после проверки', del.status === 204 || del.status === 200, 'status=' + del.status);
}

// checkout без формата
await page.goto(BASE + '/tariffs', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.getByRole('button', { name: /В корзину/i }).first().click();
await page.waitForTimeout(600);
await page.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const checkoutFields = await page.locator('body').innerText();
check('Checkout: нет выбора формата', !/Формат получения/i.test(checkoutFields));

// ---------- мобильный вид ----------
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mpage = await mob.newPage();
for (const [name, url] of [['home', '/'], ['numbers', '/numbers'], ['tariffs', '/tariffs'], ['admin', '/admin']]) {
  await mpage.goto(BASE + url, { waitUntil: 'networkidle' });
  await mpage.waitForTimeout(700);
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`Мобильный ${url}: без горизонтального скролла`, overflow <= 1, `overflow=${overflow}`);
  await mpage.screenshot({ path: path.join(OUT, `${name}-390.png`), fullPage: false });
}

await mpage.goto(BASE + '/', { waitUntil: 'networkidle' });
await mpage.waitForTimeout(600);
const mobileNav = mpage.locator('nav[aria-label="Мобильная навигация"]');
const tabsCount = await mobileNav.locator('a, button').count();
check('Мобильные табы: 5 штук', tabsCount === 5, `табов=${tabsCount}`);

const realErrors = consoleErrors.filter((t) => !/401 \(Unauthorized\)/.test(t));
check(
  'Нет console/page ошибок (кроме ожидаемого 401 на /admin без входа)',
  realErrors.length === 0,
  realErrors.slice(0, 3).join(' | '),
);

await browser.close();
fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify(results, null, 2), 'utf8');
const failed = results.filter((r) => !r.ok);
console.log(`\nИтого: ${results.length - failed.length}/${results.length} проверок пройдено`);
process.exit(failed.length ? 1 : 0);
