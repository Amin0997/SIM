import { expect, test } from './fixtures';
import type { Page, APIRequestContext } from '@playwright/test';
import {
  addNumberToCart,
  checkoutFromStorefront,
  fillCheckoutForm,
  loginAsAdmin,
} from './helpers';

/**
 * Админка работает через API: пароль проверяет сервер, CRUD уходит в
 * /api/numbers|tariffs, заказы читаются из /api/orders. Тесты требуют
 * запущенного бэкенда (Vite проксирует /api на http://localhost:4001).
 *
 * Каждый тест убирает за собой созданные сущности через API, чтобы база не
 * разрасталась между прогонами.
 */

const ADMIN_PASSWORD = 'admin';
/**
 * Номер, который тест создаёт. Разные проекты (desktop/mobile) и воркеры
 * работают параллельно на одной серверной базе — каждому нужен свой номер.
 * Формат: +7 903 741-86-XX, где XX — неповторяющийся суффикс на весь прогон.
 */
// Каждый тест делает несколько переходов + запросов к API и cleanup в finally.
test.describe.configure({ timeout: 90_000 });
/**
 * Уникальный префикс тестовых номеров: не пересекается с сидами и их поиском.
 * Номера вида +7 903 741-86-XX создаются и удаляются тестами этого модуля.
 */
const NEW_BASE_NUMBER = '+7 903 741-86-';
const TARIFF_NAME = 'МегаФон E2E Тариф';

async function adminToken(page: Page): Promise<string | null> {
  try {
    return await page.evaluate(() => window.localStorage.getItem('megaton:token'));
  } catch {
    return null;
  }
}

async function apiDelete(request: APIRequestContext, path: string, token: string): Promise<void> {
  await request.delete(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
}

/** Токен для API-очистки: из localStorage страницы, иначе отдельным логином. */
async function cleanupToken(page: Page, request: APIRequestContext): Promise<string | null> {
  const fromPage = await adminToken(page);
  if (fromPage) return fromPage;
  const response = await request
    .post('/api/auth/login', { data: { password: ADMIN_PASSWORD } })
    .catch(() => null);
  if (!response?.ok()) return null;
  const body = (await response.json()) as { token?: string };
  return body.token ?? null;
}

/** Удаляет номер по точному номеру телефона (если он остался от прошлого прогона). */
async function cleanupNumber(page: Page, request: APIRequestContext, number: string): Promise<void> {
  const token = await cleanupToken(page, request);
  if (!token) return;
  const response = await request
    .get('/api/numbers', { headers: { Authorization: `Bearer ${token}` } })
    .catch(() => null);
  if (!response?.ok()) return;
  const body = (await response.json()) as { items?: Array<{ id: string; number: string }> };
  for (const item of body.items ?? []) {
    if (item.number === number) await apiDelete(request, `/numbers/${encodeURIComponent(item.id)}`, token);
  }
}

async function cleanupTariff(page: Page, request: APIRequestContext, name: string): Promise<void> {
  const token = await cleanupToken(page, request);
  if (!token) return;
  const response = await request
    .get('/api/tariffs', { headers: { Authorization: `Bearer ${token}` } })
    .catch(() => null);
  if (!response?.ok()) return;
  const body = (await response.json()) as { items?: Array<{ id: string; name: string }> };
  for (const item of body.items ?? []) {
    if (item.name === name) await apiDelete(request, `/tariffs/${encodeURIComponent(item.id)}`, token);
  }
}

async function createNumberViaAdmin(
  page: Page,
  request: APIRequestContext,
  options: { number?: string; basePrice?: string; discount?: string; manualPrice?: string } = {},
): Promise<string> {
  const number = options.number ?? NEW_NUMBER;
  // Убираем возможный остаток именно ЭТОГО номера от упавшего прогона;
  // чужие «тестовые» номера не трогаем — параллельный воркер может создавать
  // свой номер прямо сейчас (иначе создастся гонка на удаление).
  await cleanupNumber(page, request, number);
  await page.goto('/admin/numbers/new');
  await page.locator('#number').fill(number);
  await page.locator('#basePrice').fill(options.basePrice ?? '1000');
  await page.locator('#discountPercent').fill(options.discount ?? '0');
  if (options.manualPrice !== undefined) {
    await page.locator('#manualPrice').fill(options.manualPrice);
  }
  await page.getByRole('button', { name: 'Добавить номер' }).first().click();
  await expect(page.getByText(`Номер ${number} добавлен — он уже на витрине`)).toBeVisible({
    timeout: 20_000,
  });
  return number;
}

async function searchAdminNumbers(page: Page, query: string): Promise<void> {
  await page.goto('/admin/numbers');
  await page.getByLabel('Поиск номеров').waitFor({ timeout: 20_000 });
  await page.getByLabel('Поиск номеров').fill(query);
}

/**
 * Номер, который тест создаёт. Разные проекты (desktop/mobile) и воркеры
 * работают параллельно на одной серверной базе — каждому нужен свой номер.
 * Формат: +7 900 111-22-XX, где XX — неповторяющийся суффикс на весь прогон.
 */
let NEW_NUMBER = `${NEW_BASE_NUMBER}33`;
/** Суффикс последних цифр для поиска (без разделителей). */
let NEW_DIGITS = '9001112233';


/**
 * Выбирает тестовый номер, свободный от остатков прошлых прогонов.
 *
 * Формат: `+7 903 741-86-XX`, где XX — две цифры: первая проект (2/3),
 * вторая воркер (со смещением, если номер занят). Проверка через API «видит»
 * номера прошлых прогонов, поэтому новый тест не подхватит чужую запись.
 */
async function nextTestNumber(request: APIRequestContext): Promise<void> {
  const projectDigit = test.info().project.name === 'mobile' ? '2' : '3';
  const worker = test.info().workerIndex;
  const response = await request.get('/api/numbers');
  const body = response.ok()
    ? ((await response.json()) as { items?: Array<{ number: string }> })
    : { items: [] };
  const taken = new Set((body.items ?? []).map((item) => item.number));
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const second = (worker + attempt) % 10;
    const candidate = `${NEW_BASE_NUMBER}${projectDigit}${second}`;
    if (!taken.has(candidate)) {
      NEW_NUMBER = candidate;
      NEW_DIGITS = candidate.replace(/\D/g, '');
      return;
    }
  }
  // Крайний случай: всё занято — номер по времени.
  const fallback = String(Date.now() % 10);
  NEW_NUMBER = `${NEW_BASE_NUMBER}${projectDigit}${fallback}`;
  NEW_DIGITS = NEW_NUMBER.replace(/\D/g, '');
}
/**
 * Карточка номера на витрине.
 *
 * Номер в карточке разбит подсветкой цифр (`<mark>`) и содержит дефисы и
 * пробелы, поэтому `hasText` по слитным цифрам не срабатывает. Ищем карточку
 * по кнопке «Добавить номер … в корзину»: её aria-label содержит точный номер
 * одной строкой и не зависит от разметки карточки.
 */
function storefrontCard(page: Page, number: string) {
  return page
    .locator('article, li, [role="article"]')
    .filter({ has: page.getByRole('button', { name: `Добавить номер ${number} в корзину` }) })
    .first();
}


test.describe('Админка: доступ', () => {
  test('неверный пароль -> ошибка, пароль admin -> вход и выход', async ({ page }) => {
    await page.goto('/admin');
    await page.evaluate(() => window.localStorage.removeItem('megaton:token'));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Вход в админ-панель' })).toBeVisible({
      timeout: 20_000,
    });

    await page.locator('#admin-password').fill('wrong-password');
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('alert')).toContainText('Неверный пароль', { timeout: 15_000 });

    await page.locator('#admin-password').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible({ timeout: 20_000 });
    await expect
      .poll(() => page.evaluate(() => window.localStorage.getItem('megaton:token')))
      .toBeTruthy();

    const adminNav = page.getByRole('navigation', { name: 'Разделы админки' }).first();
    await expect(adminNav.getByRole('link')).toHaveCount(5);

    await page.getByRole('button', { name: /^Выйти/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Вход в админ-панель' })).toBeVisible({
      timeout: 15_000,
    });
  });

  test('сессия переживает перезагрузку страницы (GET /api/auth/me)', async ({ page }) => {
    await loginAsAdmin(page);
    const before = await adminToken(page);
    expect(before, 'токен админки должен быть в localStorage').toBeTruthy();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible({ timeout: 20_000 });
    expect(await adminToken(page)).toBe(before);
  });
});

test.describe('Админка: номера', () => {
  test('создание номера со скидкой 20%: бейдж и итоговая цена на витрине, переживает F5', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    await nextTestNumber(request);
    const number = await createNumberViaAdmin(page, request, { discount: '20' });

    try {
      await page.goto('/numbers');
      await page.locator('#numbers-search').fill(NEW_DIGITS.slice(3, 11));
      const card = storefrontCard(page, number);
      await expect(card).toBeVisible({ timeout: 20_000 });
      await expect(card.getByText('−20%', { exact: true })).toBeVisible();
      await expect(card.getByText('800 ₽', { exact: true })).toBeVisible();
      await expect(card.getByText('1 000 ₽', { exact: true })).toBeVisible();

      // Данные из серверной базы, а не из памяти вкладки.
      await page.reload();
      await page.locator('#numbers-search').fill(NEW_DIGITS.slice(3, 11));
      await expect(page.getByText(number, { exact: true })).toBeVisible({ timeout: 20_000 });
    } finally {
      await cleanupNumber(page, request, number);
    }
  });

  test('ручная цена перекрывает скидку', async ({ page, request }) => {
    await loginAsAdmin(page);
    await nextTestNumber(request);
    await createNumberViaAdmin(page, request, { discount: '20' });

    try {
      await searchAdminNumbers(page, NEW_DIGITS);
      await page.getByRole('link', { name: `Редактировать номер ${NEW_NUMBER}` }).first().click();
      await page.locator('#manualPrice').fill('500');
      await page.getByRole('button', { name: 'Сохранить' }).first().click();
      await expect(page.getByText('обновлён')).toBeVisible({ timeout: 20_000 });

      await page.goto('/numbers');
      await page.locator('#numbers-search').fill(NEW_DIGITS.slice(3, 11));
      const card = storefrontCard(page, NEW_NUMBER);
      await expect(card).toBeVisible({ timeout: 20_000 });
      await expect(card.getByText('500 ₽', { exact: true })).toBeVisible();
      await expect(card.getByText('−50%', { exact: true })).toBeVisible();
    } finally {
      await cleanupNumber(page, request, NEW_NUMBER);
    }
  });

  test('выключение активности скрывает номер с витрины', async ({ page, request }) => {
    await loginAsAdmin(page);
    await nextTestNumber(request);
    await createNumberViaAdmin(page, request, { discount: '10' });

    try {
      await searchAdminNumbers(page, NEW_DIGITS);
      await page.getByRole('switch', { name: `Скрыть номер ${NEW_NUMBER}` }).first().click();
      await expect(page.getByText(`Номер ${NEW_NUMBER} скрыт из каталога`)).toBeVisible({
        timeout: 20_000,
      });

      await page.goto('/numbers');
      // Ищем по полному номеру теста (уникален), иначе параллельный тест
      // с другим суффиксом может оставить свою карточку в выборке.
      await page.locator('#numbers-search').fill(NEW_DIGITS.slice(3, 11));
      // Кнопки «Добавить номер … в корзину» с этим номером быть не должно.
      await expect(
        page.getByRole('button', { name: `Добавить номер ${NEW_NUMBER} в корзину` }),
      ).toHaveCount(0, { timeout: 20_000 });
      await expect(
        page.getByRole('button', { name: `Подробнее о номере ${NEW_NUMBER}` }),
      ).toHaveCount(0);
    } finally {
      await cleanupNumber(page, request, NEW_NUMBER);
    }
  });

  test('удаление номера убирает его из каталога', async ({ page, request }) => {
    await loginAsAdmin(page);
    await nextTestNumber(request);
    await createNumberViaAdmin(page, request, { discount: '15' });

    try {
      await searchAdminNumbers(page, NEW_DIGITS);
      await page.getByRole('button', { name: `Удалить номер ${NEW_NUMBER}` }).first().click();
      const confirm = page.getByRole('dialog');
      await expect(confirm.getByRole('heading', { name: 'Удалить номер?' })).toBeVisible();
      await confirm.getByRole('button', { name: 'Удалить номер' }).click();
      await expect(page.getByText(`Номер ${NEW_NUMBER} удалён`)).toBeVisible({ timeout: 20_000 });

      await page.goto('/numbers');
      await page.locator('#numbers-search').fill(NEW_DIGITS.slice(3, 11));
      await expect(
        page.getByRole('button', { name: `Добавить номер ${NEW_NUMBER} в корзину` }),
      ).toHaveCount(0, { timeout: 20_000 });
    } finally {
      // Если тест упал до удаления — убираем запись, чтобы не мешать другим прогонам.
      await cleanupNumber(page, request, NEW_NUMBER);
    }
  });
});

test.describe('Админка: тарифы', () => {
  test('создание тарифа с пакетами: виден на витрине, скрывается и удаляется', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    // Имя тарифа уникально для проекта: desktop/mobile-тесты идут параллельно
    // на одной серверной базе.
    const tariffName = `${TARIFF_NAME} ${test.info().project.name === 'mobile' ? 'M' : 'D'}`;
    await page.goto('/admin/tariffs/new');
    await page.locator('#name').waitFor({ timeout: 20_000 });

    // Поля «Форматы получения» и превью карточки больше нет.
    await expect(page.getByText('Форматы получения')).toHaveCount(0);
    await expect(page.getByText('Оформление карточки')).toHaveCount(0);

    await page.locator('#name').fill(tariffName);
    await page.locator('#price').fill('777');
    await page.locator('#description').fill('Тестовый тариф, собранный из пакетов в e2e.');

    await page.getByRole('button', { name: 'Добавить пакет' }).click();
    await page.locator('#packages-1-title').fill('Дополнительный E2E');
    await page.locator('#packages-1-internet').fill('5');
    await page.locator('#packages-1-addon').fill('50');

    await page.getByRole('button', { name: 'Добавить тариф' }).first().click();
    await expect(page.getByText(`Тариф «${tariffName}» добавлен — он уже на витрине`)).toBeVisible({
      timeout: 20_000,
    });

    try {
      await page.goto('/tariffs');
      await page.locator('#tariff-search').fill(tariffName);
      await expect(page.getByRole('heading', { name: tariffName })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText('777 ₽', { exact: true }).first()).toBeVisible();
      await expect(page.getByText('Дополнительный E2E').first()).toBeVisible();
      await expect(page.getByText('+50 ₽', { exact: true }).first()).toBeVisible();

      await page.goto('/admin/tariffs');
      await page.getByLabel('Поиск тарифов').fill(tariffName);
      await page.getByRole('switch', { name: `Скрыть тариф ${tariffName}` }).click();
      await expect(page.getByText(`Тариф «${tariffName}» скрыт с витрины`)).toBeVisible({
        timeout: 20_000,
      });

      await page.goto('/tariffs');
      await page.locator('#tariff-search').fill(tariffName);
      await expect(page.getByText('Тарифы не нашлись')).toBeVisible({ timeout: 20_000 });
    } finally {
      await page.goto('/admin/tariffs');
      await page.getByLabel('Поиск тарифов').fill(tariffName);
      await page.getByRole('button', { name: `Удалить тариф ${tariffName}` }).click();
      const confirm = page.getByRole('dialog');
      await expect(confirm.getByRole('heading', { name: 'Удалить тариф?' })).toBeVisible();
      await confirm.getByRole('button', { name: 'Удалить тариф' }).click();
      await expect(page.getByText(`Тариф «${tariffName}» удалён`)).toBeVisible({ timeout: 20_000 });

      await page.goto('/tariffs');
      await page.locator('#tariff-search').fill(tariffName);
      await expect(page.getByText('Тарифы не нашлись')).toBeVisible({ timeout: 20_000 });
      await cleanupTariff(page, request, tariffName);

    }
  });
});

test.describe('Админка: заказы', () => {
  test('заказ с витрины виден в /admin/orders', async ({ page }) => {
    const { orderName, orderId } = await checkoutFromStorefront(page);

    await loginAsAdmin(page);
    await page.goto('/admin/orders');

    await expect(page.getByRole('heading', { name: 'Заказы' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(orderName).filter({ visible: true }).first()).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/9991234567|999 123-45-67/).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(orderId, { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(/17\s*900\s*₽/).filter({ visible: true }).first()).toBeVisible();
  });
});

test.describe('Админка: сквозной заказ', () => {
  test('оформление номера и тарифа с витрины', async ({ page }) => {
    await addNumberToCart(page, '9999');
    await page.goto('/checkout');
    await fillCheckoutForm(page, {
      name: 'Пётр E2E',
      email: 'petr.e2e@example.com',
      city: 'Казань',
    });
    await page.getByRole('button', { name: 'Оформить заказ' }).click();
    await expect(page.getByRole('heading', { name: 'Спасибо! Номер забронирован' })).toBeVisible({
      timeout: 20_000,
    });

    await loginAsAdmin(page);
    await page.goto('/admin/orders');
    await expect(page.getByText('Пётр E2E').filter({ visible: true }).first()).toBeVisible({
      timeout: 20_000,
    });
  });
});

test.describe('Админка: удалённые блоки', () => {
  test('нет «Быстрые действия», «Как хранятся данные» и «Сброс демо-данных»', async ({ page }) => {
    await loginAsAdmin(page);

    const dashboard = await page.locator('body').innerText();
    expect(dashboard).not.toContain('Быстрые действия');
    expect(dashboard).not.toContain('Как хранятся данные');

    await page.goto('/admin/settings');
    await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible({ timeout: 20_000 });
    const settings = await page.locator('body').innerText();
    expect(settings).not.toContain('Сброс демо-данных');
    expect(settings).not.toContain('Сбросить к демо');
    await expect(page.getByRole('button', { name: /Сменить пароль/ })).toBeVisible();

    await page.goto('/admin/numbers/new');
    await page.locator('#number').waitFor({ timeout: 20_000 });
    const editor = await page.locator('body').innerText();
    expect(editor).not.toContain('Оформление карточки');
    expect(editor).not.toContain('Формат получения');
  });
});
