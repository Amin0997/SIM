/**
 * Проверка заказа: полный сценарий «витрина → завершение → история».
 *
 * Запуск (app/): `node scripts/orders-history-verify.mjs`
 * Требует запущенные серверы: API на :4001 и Vite на :5173 (proxy /api).
 * Скриншоты — app/screenshots/orders-history/.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const DB_FILE = process.env.DB_FILE ?? path.resolve('..', 'server', 'data', 'db.json');
const OUT = 'screenshots/orders-history';
mkdirSync(OUT, { recursive: true });

const results = [];
const consoleErrors = [];
const createdOrderIds = [];
let token = '';

const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });

function watchPage(page) {
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`);
  });
}

/** Логин админа через API + токен в localStorage (как в e2e-хелперах). */
async function loginViaToken(page) {
  const response = await page.request.post(`${BASE}/api/auth/login`, { data: { password: 'admin' } });
  if (!response.ok()) throw new Error(`login failed: ${response.status()}`);
  const body = (await response.json());
  token = body.token;
  await page.addInitScript((value) => window.localStorage.setItem('megaton:token', value), token);
}

async function api(pathname, options = {}) {
  const response = await fetch(`${BASE}/api${pathname}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => null);
  return { status: response.status, body };
}

async function createOrderViaApi(customer, items) {
  const { status, body } = await api('/orders', {
    method: 'POST',
    body: JSON.stringify({ customer, items }),
  });
  if (status !== 201) throw new Error(`create order failed: ${status} ${JSON.stringify(body)}`);
  createdOrderIds.push(body.id);
  return body;
}

async function completeOrderViaApi(id) {
  const { status, body } = await api(`/orders/${encodeURIComponent(id)}/complete`, { method: 'PATCH' });
  if (status !== 200) throw new Error(`complete order failed: ${status} ${JSON.stringify(body)}`);
  return body;
}

async function expectVisible(page, locator, timeout = 20_000) {
  await locator.waitFor({ state: 'visible', timeout });
}

async function waitGone(locator, timeout = 15_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if ((await locator.count()) === 0) return true;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

async function visibleTextCount(page, text, exact = true) {
  return page.getByText(text, { exact }).filter({ visible: true }).count();
}

async function scrollMetrics(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}

/** 1440: пустая история и текущие заказы (до сценария). */
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
  const page = await context.newPage();
  watchPage(page);
  await loginViaToken(page);

  await page.goto(`${BASE}/admin/history`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'История заказов' }));
  const historyEmpty = await page.getByText('История пока пуста').filter({ visible: true }).count();
  check('История: empty state до завершения заказов', historyEmpty > 0);
  await page.evaluate(() => document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove()));
  await page.screenshot({ path: `${OUT}/history-empty-1440.png`, fullPage: true });

  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'Заказы' }));
  await page.screenshot({ path: `${OUT}/orders-before-1440.png`, fullPage: true });

  await context.close();
}

/** Полный сценарий в реальном браузере: заказ с витрины → завершение в админке. */
let storefrontOrderId = '';
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
  const page = await context.newPage();
  watchPage(page);
  await loginViaToken(page);

  // 1. Витрина: добавляем номер в корзину.
  await page.goto(`${BASE}/numbers`, { waitUntil: 'domcontentloaded' });
  await page.locator('#numbers-search').fill('9999');
  const addButton = page.getByRole('button', { name: /^Добавить номер .* в корзину/ }).first();
  await expectVisible(page, addButton, 25_000);
  await addButton.click();
  check('Витрина: номер добавлен в корзину', true);

  // 2. Checkout: контакты + способ получения + (если есть) способ связи.
  await page.goto(`${BASE}/checkout`, { waitUntil: 'domcontentloaded' });
  await expectVisible(page, page.locator('#checkout-name'));
  await page.locator('#checkout-name').fill('Анна История');
  await page.locator('#checkout-phone').fill('9167778899');
  await page.locator('#checkout-email').fill('anna.history@example.com');
  await page.locator('#checkout-city').click();
  await page.getByRole('option', { name: 'Москва', exact: true }).click();
  await page.getByRole('checkbox').check();

  // Блок «Предпочитаемый способ связи» делает параллельный агент; если он уже
  // есть — проверяем, что витрина реально отправляет WhatsApp.
  let pickedPreferredContact = 'call (по умолчанию)';
  const contactGroup = page.getByRole('radiogroup', { name: /способ связи/i });
  if ((await contactGroup.count()) > 0) {
    const whatsapp = contactGroup.getByText('WhatsApp', { exact: true }).first();
    if ((await whatsapp.count()) > 0) {
      await whatsapp.click();
      pickedPreferredContact = 'whatsapp';
    }
  }

  await page.getByRole('button', { name: 'Оформить заказ' }).click();
  await expectVisible(page, page.getByRole('heading', { name: 'Спасибо! Номер забронирован' }), 25_000);
  const successText = await page.locator('main').innerText();
  storefrontOrderId = /MT-[A-Z0-9]{4}/.exec(successText)?.[0] ?? '';
  if (storefrontOrderId) createdOrderIds.push(storefrontOrderId);
  check('Витрина: заказ оформлен', Boolean(storefrontOrderId), storefrontOrderId);

  const created = await api(`/orders/${storefrontOrderId}`);
  check(
    'Сервер: новый заказ с витрины status=new',
    created.body?.status === 'new' && created.body?.completedAt === null,
    `preferredContact=${created.body?.customer?.preferredContact} (выбрано: ${pickedPreferredContact})`,
  );
  if (pickedPreferredContact === 'whatsapp') {
    check('Сервер: витрина передала preferredContact=whatsapp', created.body?.customer?.preferredContact === 'whatsapp');
  }

  // 3. Админка → Заказы: кнопка «Завершить заказ» с подтверждением.
  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'Заказы' }));
  const rowOrderId = page.getByText(storefrontOrderId, { exact: true }).first();
  await expectVisible(page, rowOrderId);
  await page.getByRole('button', { name: `Завершить заказ ${storefrontOrderId}` }).first().click();
  const dialog = page.getByRole('dialog');
  await expectVisible(page, dialog);
  const dialogTitle = await dialog.getByRole('heading').innerText();
  check('Админка: диалог подтверждения завершения', dialogTitle.includes('Завершить заказ'), dialogTitle);
  await dialog.getByRole('button', { name: 'Завершить заказ' }).click();
  await expectVisible(
    page,
    page.getByText(`Заказ ${storefrontOrderId} завершён`).filter({ visible: true }).first(),
    20_000,
  );
  check('Админка: тост «заказ завершён»', true);
  const leftOrders = await waitGone(page.getByText(storefrontOrderId, { exact: true }));
  check('Админка: заказ исчез из «Заказов»', leftOrders);

  // 4. История: заказ появился, детали раскрываются.
  await page.goto(`${BASE}/admin/history`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'История заказов' }));
  await expectVisible(page, page.getByText(storefrontOrderId, { exact: true }).first());
  check('Админка: заказ появился в «Истории»', true);
  await page.getByRole('button', { name: `Показать детали заказа ${storefrontOrderId}` }).first().click();
  await expectVisible(page, page.getByText('Покупатель и получение').first());
  const historyBody = await page.locator('body').innerText();
  check(
    'История: в деталях видны дата завершения, получение, способ связи',
    historyBody.includes('Завершён') && historyBody.includes('Связь:') && historyBody.includes('eSIM на e-mail'),
  );

  // 5. Поиск по истории.
  await page.locator('#history-search').fill(storefrontOrderId);
  await new Promise((resolve) => setTimeout(resolve, 400));
  check('История: поиск по номеру заказа', (await visibleTextCount(page, storefrontOrderId)) >= 1);
  await page.locator('#history-search').fill('несуществующий-заказ-xyz');
  await new Promise((resolve) => setTimeout(resolve, 400));
  const noResults = await page.getByText('Ничего не найдено').filter({ visible: true }).count();
  check('История: состояние «Ничего не найдено»', noResults > 0);
  await page.getByRole('button', { name: 'Сбросить фильтры' }).first().click();
  await new Promise((resolve) => setTimeout(resolve, 700));

  await page.evaluate(() => document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove()));
  await page.screenshot({ path: `${OUT}/history-after-complete-1440.png`, fullPage: true });

  // 6. F5: данные сохраняются (история и заказы читаются с сервера).
  await page.reload({ waitUntil: 'networkidle' });
  await expectVisible(page, page.getByText(storefrontOrderId, { exact: true }).first());
  check('История: заказ сохраняется после F5', true);
  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await new Promise((resolve) => setTimeout(resolve, 600));
  check('Заказы: после F5 завершённого заказа нет', (await visibleTextCount(page, storefrontOrderId)) === 0);
  await page.goto(`${BASE}/admin/history`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${OUT}/history-1440.png`, fullPage: true });
  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${OUT}/orders-1440.png`, fullPage: true });

  // 7. db.json на диске: статус и дата завершения.
  const db = JSON.parse(readFileSync(DB_FILE, 'utf8'));
  const stored = (db.orders ?? []).find((order) => order.id === storefrontOrderId);
  check(
    'db.json: status=completed и completedAt заполнен',
    stored?.status === 'completed' && typeof stored?.completedAt === 'string' && stored.completedAt.length > 10,
    stored ? `status=${stored.status}, completedAt=${stored.completedAt}` : 'заказ не найден в db.json',
  );

  await context.close();
}

/** Наполняем историю и заказы для аккуратных скриншотов (черновики удалим в конце). */
{
  const baseCustomer = {
    name: 'Покупатель',
    phone: '+7 916 000-00-01',
    email: 'demo.history@example.com',
    delivery: 'eSIM',
    city: 'Москва',
  };
  const first = await createOrderViaApi(
    { ...baseCustomer, name: 'Игорь Смирнов', email: 'igor@example.com', city: 'Казань', preferredContact: 'telegram' },
    [{ kind: 'tariff', id: 'mf-optimum', qty: 1 }],
  );
  await completeOrderViaApi(first.id);
  const second = await createOrderViaApi(
    { ...baseCustomer, name: 'Мария Кузнецова', email: 'maria@example.com', city: 'Санкт-Петербург', delivery: 'салон', preferredContact: 'whatsapp' },
    [
      { kind: 'tariff', id: 'mf-comfort', qty: 1 },
      { kind: 'tariff', id: 'mf-lite', qty: 2 },
    ],
  );
  await completeOrderViaApi(second.id);
  await createOrderViaApi(
    { ...baseCustomer, name: 'Пётр Новый', email: 'petr@example.com', city: 'Москва' },
    [{ kind: 'tariff', id: 'mf-start', qty: 1 }],
  );
  check('Подготовка скриншотов: 2 завершённых + новый заказ через API', true);
}

/** Скриншоты 1440/390 после наполнения + мобильные проверки. */
for (const [size, viewport] of [
  ['1440', { width: 1440, height: 900 }],
  ['390', { width: 390, height: 844 }],
]) {
  const context = await browser.newContext({
    viewport,
    locale: 'ru-RU',
    isMobile: size === '390',
    hasTouch: size === '390',
  });
  const page = await context.newPage();
  watchPage(page);
  await loginViaToken(page);

  await page.goto(`${BASE}/admin/history`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'История заказов' }));
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.evaluate(() => document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove()));
  if (size === '390') {
    // Натуральный вид: фиксированные нижние табы на первом экране.
    await page.screenshot({ path: `${OUT}/history-${size}-viewport.png` });
    // Full-page: табы переводим в поток, иначе они «висят» посреди длинного снимка.
    await page.addStyleTag({
      content: 'nav[aria-label="Разделы админки"]{position:static!important;inset:auto!important;}',
    });
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await page.screenshot({ path: `${OUT}/history-${size}.png`, fullPage: true });
  const historyMetrics = await scrollMetrics(page);
  check(`История ${size}: без горизонтального скролла`, historyMetrics.scrollWidth <= historyMetrics.clientWidth + 1, JSON.stringify(historyMetrics));

  await page.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'Заказы' }));
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.evaluate(() => document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove()));
  if (size === '390') {
    await page.screenshot({ path: `${OUT}/orders-${size}-viewport.png` });
    await page.addStyleTag({
      content: 'nav[aria-label="Разделы админки"]{position:static!important;inset:auto!important;}',
    });
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await page.screenshot({ path: `${OUT}/orders-${size}.png`, fullPage: true });
  const ordersMetrics = await scrollMetrics(page);
  check(`Заказы ${size}: без горизонтального скролла`, ordersMetrics.scrollWidth <= ordersMetrics.clientWidth + 1, JSON.stringify(ordersMetrics));

  // «Обзор»: счётчики новых/завершённых заказов и ссылки на историю.
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await expectVisible(page, page.getByRole('heading', { name: 'Обзор' }));
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.evaluate(() => document.querySelectorAll('[data-sonner-toast]').forEach((el) => el.remove()));
  const dashboardText = (await page.locator('body').innerText()).toLowerCase();
  check(
    `Обзор ${size}: счётчики новых и завершённых заказов`,
    dashboardText.includes('новые заказы') && dashboardText.includes('в истории') && dashboardText.includes('история'),
  );
  await page.screenshot({ path: `${OUT}/dashboard-${size}.png`, fullPage: true });

  if (size === '390') {
    const nav = page.getByRole('navigation', { name: 'Разделы админки' }).last();
    const links = nav.getByRole('link');
    check('Мобильные табы: 6 разделов (включая «Историю»)', (await links.count()) === 6);
    const labels = await links.allInnerTexts();
    check('Мобильные табы: есть «История»', labels.some((label) => label.includes('История')), labels.join(' | '));
    const tabsFit = await page.evaluate(() => {
      const link = [...document.querySelectorAll('nav a')].find((item) => item.textContent?.includes('Настройки'));
      if (!link) return null;
      return { width: link.getBoundingClientRect().width, scrollWidth: link.scrollWidth };
    });
    check('Мобильные табы: подписи не обрезаны', Boolean(tabsFit) && (tabsFit?.scrollWidth ?? 0) <= (tabsFit?.width ?? 0) + 1);
  }

  await context.close();
}

/** API-проверки статусов после сценария. */
{
  const completed = await api('/orders?status=completed');
  const fresh = await api('/orders?status=new');
  check(
    'API: завершённые и новые заказы разделены',
    completed.status === 200 && fresh.status === 200 &&
      completed.body.items.every((order) => order.status === 'completed') &&
      fresh.body.items.every((order) => order.status === 'new'),
    `completed=${completed.body?.items?.length}, new=${fresh.body?.items?.length}, counts=${JSON.stringify(fresh.body?.counts)}`,
  );
  const health = await api('/health');
  check(
    'API: health counts.ordersNew/ordersCompleted',
    typeof health.body?.counts?.ordersNew === 'number' && typeof health.body?.counts?.ordersCompleted === 'number',
    JSON.stringify(health.body?.counts),
  );
}

/** Очистка тестовых заказов через API (демо-база возвращается в исходное состояние). */
{
  for (const id of createdOrderIds) {
    await api(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  const all = await api('/orders');
  const leftovers = (all.body?.items ?? []).filter((order) => createdOrderIds.includes(order.id));
  check('Очистка: тестовые заказы удалены через API', leftovers.length === 0, `осталось ${leftovers.length}`);
}

await browser.close();

const failed = results.filter((item) => !item.ok);
console.log(`\nИТОГО: ${results.length - failed.length}/${results.length} проверок пройдено`);
if (failed.length > 0) console.log('Провалено:', failed.map((item) => item.name).join('; '));
if (consoleErrors.length > 0) {
  console.log('Ошибки консоли браузера:', consoleErrors.slice(0, 10).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Ошибок JS/консоли в браузере нет.');
}
if (failed.length > 0) process.exitCode = 1;
