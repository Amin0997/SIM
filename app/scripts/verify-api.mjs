/**
 * Проверка интеграции с API и админки в headless Chrome.
 * Запуск: node scripts/verify-api.mjs [baseUrl]
 *
 * Сценарии:
 *  1. витрина /numbers и /tariffs грузятся с сервера (в разметке нет «Формат получения»);
 *  2. админка: неверный пароль → ошибка; вход admin; сессия переживает F5;
 *  3. создание номера со скидкой → виден на /numbers и после F5;
 *  4. ручная цена перекрывает скидку;
 *  5. удаление → номер исчезает;
 *  6. тариф с пакетами → виден на /tariffs;
 *  7. заказ с витрины → есть в /admin/orders и в server/data/db.json;
 *  8. нет блоков «Быстрые действия», «Как хранятся данные», «Сброс демо-данных»,
 *     «Оформление карточки», нет сортировки «По популярности».
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:5180';
/** Прямое обращение к API (для очистки прошлых прогонов). */
const API_BASE = process.argv[3] ?? 'http://127.0.0.1:4001/api';
const DB_FILE = path.resolve('../server/data/db.json');
const OUT = 'screenshots/api';
mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const DB_LOCK_NUMBER = '+7 905 777-77-01';
const DB_LOCK_SUFFIX = '7701';
const TARIFF_NAME = 'МегаФон API-Тариф';
const ORDER_NAME = 'Иван API-Проверка';
const ORDER_PHONE = '+7 (999) 123-45-67';

/**
 * Чистим артефакты прошлых прогонов через API (idempotent-запуск):
 * иначе повторный прогон падает на дубликате номера.
 */
async function cleanupPreviousRun() {
  const loginResponse = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'admin' }),
  });
  if (!loginResponse.ok) return;
  const { token } = await loginResponse.json();
  const auth = { Authorization: `Bearer ${token}` };
  const numbers = await (await fetch(`${API_BASE}/numbers`)).json();
  for (const item of numbers.items.filter((entry) => entry.number === DB_LOCK_NUMBER)) {
    await fetch(`${API_BASE}/numbers/${encodeURIComponent(item.id)}`, { method: 'DELETE', headers: auth });
  }
  const tariffs = await (await fetch(`${API_BASE}/tariffs`)).json();
  for (const item of tariffs.items.filter((entry) => entry.name === TARIFF_NAME)) {
    await fetch(`${API_BASE}/tariffs/${encodeURIComponent(item.id)}`, { method: 'DELETE', headers: auth });
  }
  const orders = await (await fetch(`${API_BASE}/orders`, { headers: auth })).json();
  for (const item of orders.items.filter((entry) => entry.customer.name === ORDER_NAME)) {
    await fetch(`${API_BASE}/orders/${encodeURIComponent(item.id)}`, { method: 'DELETE', headers: auth });
  }
}

await cleanupPreviousRun();

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
const page = await context.newPage();
const consoleErrors = [];
page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error' && !message.text().includes('favicon')) {
    consoleErrors.push(message.text());
  }
});

async function goesToNumbers() {
  await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
}

try {
  /* ---------------------------- 1. витрина ---------------------------- */
  await goesToNumbers();
  const addNumberButtons = await page.getByRole('button', { name: /в корзину/i }).count();
  check('витрина /numbers: карточки номеров с сервера', addNumberButtons > 0, `кнопок «в корзину»: ${addNumberButtons}`);
  const bodyNumbers = await page.locator('body').innerText();
  check('витрина /numbers: нет фильтра «Формат получения»', !bodyNumbers.includes('Формат получения'));
  check('витрина /numbers: есть сортировка без «По популярности»', bodyNumbers.includes('Сортировка') && !bodyNumbers.includes('По популярности'));

  await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const bodyTariffs = await page.locator('body').innerText();
  const tariffCards = await page.getByRole('button', { name: /^Добавить тариф .* в корзину/ }).count();
  check('витрина /tariffs: карточки тарифов с сервера', tariffCards > 0, `карточек: ${tariffCards}`);
  check('витрина /tariffs: нет фильтра «Формат получения»', !bodyTariffs.includes('Формат получения'));
  check('витрина: нет сортировки «По популярности»', !bodyTariffs.includes('По популярности') && !bodyNumbers.includes('По популярности'));

  /* ------------------------- 2. вход в админку ------------------------ */
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await page.locator('#admin-password').fill('nope-wrong');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.waitForTimeout(700);
  const wrongPassText = await page.locator('[role="alert"]').first().textContent().catch(() => '');
  check('неверный пароль → ошибка «Неверный пароль»', (wrongPassText ?? '').includes('Неверный'), wrongPassText);

  await page.locator('#admin-password').fill('admin');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.getByRole('heading', { name: 'Обзор' }).waitFor({ timeout: 15000 });
  check('вход по паролю admin → «Обзор»', true);
  const token = await page.evaluate(() => window.localStorage.getItem('megaton:token'));
  check("токен в localStorage 'megaton:token'", Boolean(token), token ? `${token.slice(0, 14)}…` : '');
  const legacy = await page.evaluate(() => window.localStorage.getItem('megaton:v1'));
  check("старый ключ 'megaton:v1' не используется", legacy === null);

  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Обзор' }).waitFor({ timeout: 15000 });
  check('сессия переживает F5 (GET /api/auth/me)', true);

  const dashboardText = await page.locator('body').innerText();
  check('дашборд: нет «Быстрые действия»', !dashboardText.includes('Быстрые действия'));
  check('дашборд: нет «Как хранятся данные»', !dashboardText.includes('Как хранятся данные'));

  await page.goto(`${BASE}/admin/settings`, { waitUntil: 'networkidle' });
  // Параллельные агенты меняют код → Vite делает HMR-перезагрузку; ждём заголовок раздела.
  await page.getByRole('heading', { name: 'Настройки' }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(400);
  const settingsText = await page.locator('body').innerText();
  check('настройки: нет «Сброс демо-данных»', !settingsText.includes('Сброс демо-данных') && !settingsText.includes('Сбросить к демо'));
  check('настройки: есть смена пароля', settingsText.includes('Сменить пароль'));

  /* ------------------------- 3. создание номера ----------------------- */
  await page.goto(`${BASE}/admin/numbers/new`, { waitUntil: 'networkidle' });
  await page.locator('#number').waitFor({ timeout: 20000 });
  const formText = await page.locator('body').innerText();
  check('редактор номера: нет поля «Формат получения»', !formText.includes('Формат получения'));
  check('редактор номера: нет блока «Оформление карточки»', !formText.includes('Оформление карточки'));
  await page.locator('#number').fill(DB_LOCK_NUMBER);
  await page.locator('#basePrice').fill('1000');
  await page.locator('#discountPercent').fill('20');
  await page.getByRole('button', { name: 'Добавить номер' }).first().click();
  await page.getByText('уже на витрине').first().waitFor({ timeout: 15000 });
  check('номер создан через API', true);

  const dbAfterCreate = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  const createdInDb = dbAfterCreate.numbers.find((n) => n.number === DB_LOCK_NUMBER);
  check('номер есть в server/data/db.json', Boolean(createdInDb), createdInDb ? `discount=${createdInDb.discountPercent}` : '');

  await goesToNumbers();
  await page.locator('#numbers-search').fill('905777');
  const numberCardText = await page.locator('body').innerText();
  check('новый номер виден на /numbers', numberCardText.includes(DB_LOCK_NUMBER));
  check('скидка −20% видна на витрине', numberCardText.includes('−20%'));
  check('итоговая цена 800 ₽ (1000 − 20%)', numberCardText.includes('800 ₽'));

  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#numbers-search').fill('905777');
  await page.waitForTimeout(400);
  const afterReload = await page.locator('body').innerText();
  check('номер виден после F5 (данные из БД)', afterReload.includes(DB_LOCK_NUMBER));

  /* --------------------- 4. ручная цена важнее ------------------------ */
  await page.goto(`${BASE}/admin/numbers`, { waitUntil: 'networkidle' });
  await page.getByLabel('Поиск номеров').fill('905777');
  await page.getByRole('link', { name: `Редактировать номер ${DB_LOCK_NUMBER}` }).first().click();
  await page.locator('#manualPrice').fill('500');
  await page.getByRole('button', { name: 'Сохранить' }).first().click();
  await page.getByText('обновлён').first().waitFor({ timeout: 15000 });

  const dbAfterPatch = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  const patched = dbAfterPatch.numbers.find((n) => n.number === DB_LOCK_NUMBER);
  check('ручная цена записана в БД', patched?.manualPrice === 500, `manualPrice=${patched?.manualPrice}`);

  await goesToNumbers();
  await page.locator('#numbers-search').fill('905777');
  await page.waitForTimeout(400);
  const manualText = await page.locator('body').innerText();
  check('ручная цена 500 ₽ перекрывает скидку', manualText.includes('500 ₽'));
  check('бейдж −50% (500 от 1000)', manualText.includes('−50%'));

  /* --------------------------- 5. удаление --------------------------- */
  await page.goto(`${BASE}/admin/numbers`, { waitUntil: 'networkidle' });
  await page.getByLabel('Поиск номеров').fill('905777');
  await page.getByRole('button', { name: `Удалить номер ${DB_LOCK_NUMBER}` }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить номер' }).click();
  await page.getByText('удалён').first().waitFor({ timeout: 15000 });
  const dbAfterDelete = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  check('номер удалён из db.json', !dbAfterDelete.numbers.some((n) => n.number === DB_LOCK_NUMBER));

  await goesToNumbers();
  await page.locator('#numbers-search').fill('905777');
  await page.waitForTimeout(500);
  const afterDelete = await page.locator('body').innerText();
  check('удалённого номера нет на /numbers', !afterDelete.includes(DB_LOCK_NUMBER));

  /* ---------------------------- 6. тариф ----------------------------- */
  await page.goto(`${BASE}/admin/tariffs/new`, { waitUntil: 'networkidle' });
  await page.locator('#name').waitFor({ timeout: 20000 });
  const tariffFormText = await page.locator('body').innerText();
  check('редактор тарифа: нет блока «Форматы получения»', !tariffFormText.includes('Форматы получения'));
  check('редактор тарифа: нет «Оформление карточки»', !tariffFormText.includes('Оформление карточки'));
  await page.locator('#name').fill(TARIFF_NAME);
  await page.locator('#price').fill('777');
  await page.locator('#description').fill('Тестовый тариф, собранный через API-проверку.');
  await page.getByRole('button', { name: 'Добавить пакет' }).click();
  await page.locator('#packages-1-title').fill('Дополнительный пакет');
  await page.locator('#packages-1-internet').fill('5');
  await page.locator('#packages-1-addon').fill('50');
  await page.getByRole('button', { name: 'Добавить тариф' }).first().click();
  await page.getByText('уже на витрине').first().waitFor({ timeout: 15000 });

  const dbAfterTariff = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  const tariffInDb = dbAfterTariff.tariffs.find((t) => t.name === TARIFF_NAME);
  check('тариф с пакетами есть в db.json', Boolean(tariffInDb), `packages=${tariffInDb?.packages.length}`);
  check('у тарифа в БД нет поля formats', tariffInDb ? !('formats' in tariffInDb) : false);

  await page.goto(`${BASE}/tariffs`, { waitUntil: 'networkidle' });
  await page.locator('#tariff-search').fill('API-Тариф');
  await page.waitForTimeout(500);
  const tariffsText = await page.locator('body').innerText();
  check('новый тариф виден на /tariffs', tariffsText.includes(TARIFF_NAME));
  check('пакет тарифа виден на витрине', tariffsText.includes('Дополнительный пакет'));
  check('доплата +50 ₽ видна', tariffsText.includes('+50 ₽'));

  /* ---------------------------- 7. заказ ----------------------------- */
  await goesToNumbers();
  await page.locator('#numbers-search').fill('9999');
  await page.waitForTimeout(600);
  const addForCheckout = page.getByRole('button', { name: /Добавить номер .* в корзину/ }).first();
  await addForCheckout.waitFor({ timeout: 15000 });
  await addForCheckout.click();
  await page.waitForTimeout(600);
  const cartStored = await page.evaluate(() => window.localStorage.getItem('megaton:cart'));
  check('корзина сохраняется в localStorage', Boolean(cartStored && cartStored.includes('number')), cartStored ?? '');
  await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  check('корзина переживает переход на /checkout', (await page.locator('#checkout-name').count()) > 0);
  await page.locator('#checkout-name').fill(ORDER_NAME);
  await page.locator('#checkout-phone').fill('9991234567');
  await page.locator('#checkout-email').fill('api.check@example.com');
  await page.locator('#checkout-city').click();
  await page.getByRole('option', { name: 'Москва', exact: true }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Оформить заказ' }).click();
  await page.getByRole('heading', { name: /Номер забронирован/ }).waitFor({ timeout: 20000 });
  const successText = await page.locator('body').innerText();
  const orderIdMatch = successText.match(/MT-[A-Z0-9]{3,}/);
  check('экран успеха: номер заказа с сервера', Boolean(orderIdMatch), orderIdMatch?.[0]);

  const dbAfterOrder = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  const orderInDb = dbAfterOrder.orders.find((o) => o.customer.name === ORDER_NAME);
  check('заказ в server/data/db.json', Boolean(orderInDb), orderInDb ? `${orderInDb.id} на ${orderInDb.total} ₽` : '');
  check('номер заказа совпадает с ответом сервера', Boolean(orderInDb && orderIdMatch && orderInDb.id === orderIdMatch[0]));
  check('сервер сам посчитал итог (17 900 ₽)', orderInDb?.total === 17900, `total=${orderInDb?.total}`);

  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const ordersText = await page.locator('body').innerText();
  check('заказ виден в /admin/orders', ordersText.includes(ORDER_NAME));
  check('в админке видны контакты заказа', ordersText.includes(ORDER_PHONE) || ordersText.includes('9991234567'));
  check('в админке видна сумма заказа', /17\s*900\s*₽/.test(ordersText));

  /* ----------------------------- скриншоты ---------------------------- */
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-dashboard-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/numbers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-numbers-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/tariffs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-tariffs-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/settings`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-settings-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-orders-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/numbers/new`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/admin-number-editor-1440.png`, fullPage: true });

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await mobilePage.locator('#admin-password').fill('admin');
  await mobilePage.getByRole('button', { name: 'Войти' }).click();
  await mobilePage.getByRole('heading', { name: 'Обзор' }).waitFor({ timeout: 15000 });
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: `${OUT}/admin-dashboard-390.png`, fullPage: true });
  await mobilePage.goto(`${BASE}/admin/numbers`, { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: `${OUT}/admin-numbers-390.png`, fullPage: true });
  await mobilePage.goto(`${BASE}/admin/numbers/new`, { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: `${OUT}/admin-number-editor-390.png`, fullPage: true });
  const mobileMetrics = await mobilePage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  check(
    'мобильная админка без горизонтального скролла',
    mobileMetrics.scrollWidth <= mobileMetrics.clientWidth + 1,
    JSON.stringify(mobileMetrics),
  );
  await mobile.close();
} catch (error) {
  check('НЕОЖИДАННАЯ ОШИБКА', false, error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error));
  await page.screenshot({ path: `${OUT}/failure.png`, fullPage: true }).catch(() => {});
}

await browser.close();

const realErrors = consoleErrors.filter(
  (text) => !/Failed to load resource|status of 401|status of 404|ERR_ABORTED/i.test(text),
);
if (realErrors.length > 0) {
  console.log('\nCONSOLE ERRORS:');
  for (const error of realErrors) console.log(` - ${error}`);
}

const failed = results.filter((result) => !result.ok);
console.log(`\nИтого: ${results.length - failed.length}/${results.length} проверок пройдено`);
if (failed.length > 0) {
  console.log('Провалены:');
  for (const item of failed) console.log(` - ${item.name}${item.detail ? `: ${item.detail}` : ''}`);
  process.exitCode = 1;
}
