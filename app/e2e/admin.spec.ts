import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import {
  addNumberToCart,
  checkoutFromStorefront,
  fillCheckoutForm,
  loginAsAdmin,
} from './helpers';

const NEW_NUMBER = '+7 900 111-22-33';

async function createNumberViaAdmin(
  page: Page,
  options: { number?: string; basePrice?: string; discount?: string; manualPrice?: string } = {},
): Promise<string> {
  const number = options.number ?? NEW_NUMBER;
  await page.goto('/admin/numbers/new');
  await page.locator('#number').fill(number);
  await page.locator('#basePrice').fill(options.basePrice ?? '1000');
  await page.locator('#discountPercent').fill(options.discount ?? '0');
  if (options.manualPrice !== undefined) {
    await page.locator('#manualPrice').fill(options.manualPrice);
  }
  await page.getByRole('button', { name: 'Добавить номер' }).first().click();
  await expect(page.getByText(`Номер ${number} добавлен — он уже на витрине`)).toBeVisible();
  return number;
}

async function searchAdminNumbers(page: Page, query: string): Promise<void> {
  await page.goto('/admin/numbers');
  await page.getByLabel('Поиск номеров').fill(query);
}

test.describe('Админка: доступ', () => {
  test('неверный пароль -> ошибка, пароль admin -> вход и выход', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Вход в админ-панель' })).toBeVisible();

    await page.locator('#admin-password').fill('wrong-password');
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('alert')).toContainText('Неверный пароль');

    await page.locator('#admin-password').fill('admin');
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible();

    const adminNav = page.getByRole('navigation', { name: 'Разделы админки' }).first();
    await expect(adminNav.getByRole('link')).toHaveCount(5);

    await page.getByRole('button', { name: /^Выйти/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Вход в админ-панель' })).toBeVisible();
  });
});

test.describe('Админка: номера', () => {
  test('создание номера со скидкой 20%: бейдж и итоговая цена на витрине', async ({ page }) => {
    await loginAsAdmin(page);
    const number = await createNumberViaAdmin(page, { discount: '20' });

    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('900111');
    await expect(page.getByText(number, { exact: true })).toBeVisible();
    await expect(page.getByText('−20%', { exact: true })).toBeVisible();
    await expect(page.getByText('800 ₽', { exact: true })).toBeVisible();
    await expect(page.getByText('1 000 ₽', { exact: true })).toBeVisible();
  });

  test('ручная цена перекрывает скидку', async ({ page }) => {
    await loginAsAdmin(page);
    await createNumberViaAdmin(page, { discount: '20' });

    await searchAdminNumbers(page, '9001112233');
    await page.getByRole('link', { name: `Редактировать номер ${NEW_NUMBER}` }).click();
    await page.locator('#manualPrice').fill('500');
    await page.getByRole('button', { name: 'Сохранить' }).first().click();
    await expect(page.getByText(`Номер ${NEW_NUMBER} обновлён`)).toBeVisible();

    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('900111');
    await expect(page.getByText('500 ₽', { exact: true })).toBeVisible();
    await expect(page.getByText('−50%', { exact: true })).toBeVisible();
  });

  test('выключение активности скрывает номер с витрины', async ({ page }) => {
    await loginAsAdmin(page);
    await createNumberViaAdmin(page, { discount: '10' });

    await searchAdminNumbers(page, '9001112233');
    await page.getByRole('switch', { name: `Скрыть номер ${NEW_NUMBER}` }).click();
    await expect(page.getByText(`Номер ${NEW_NUMBER} скрыт из каталога`)).toBeVisible();

    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('900111');
    await expect(page.getByText('Ничего не нашлось')).toBeVisible();
  });

  test('удаление номера убирает его из каталога', async ({ page }) => {
    await loginAsAdmin(page);
    await createNumberViaAdmin(page, { discount: '15' });

    await searchAdminNumbers(page, '9001112233');
    await page.getByRole('button', { name: `Удалить номер ${NEW_NUMBER}` }).click();
    const confirm = page.getByRole('dialog');
    await expect(confirm.getByRole('heading', { name: 'Удалить номер?' })).toBeVisible();
    await confirm.getByRole('button', { name: 'Удалить номер' }).click();
    await expect(page.getByText(`Номер ${NEW_NUMBER} удалён`)).toBeVisible();

    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('900111');
    await expect(page.getByText('Ничего не нашлось')).toBeVisible();
  });
});

test.describe('Админка: тарифы', () => {
  test('создание тарифа с пакетами: виден на витрине, скрывается и удаляется', async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tariffs/new');

    await page.locator('#name').fill('МегаФон E2E Тариф');
    await page.locator('#price').fill('777');
    await page.locator('#description').fill('Тестовый тариф, собранный из пакетов в e2e.');

    await page.getByRole('button', { name: 'Добавить пакет' }).click();
    await page.locator('#packages-1-title').fill('Дополнительный E2E');
    await page.locator('#packages-1-internet').fill('5');
    await page.locator('#packages-1-addon').fill('50');

    await page.getByRole('button', { name: 'Добавить тариф' }).first().click();
    await expect(page.getByText('Тариф «МегаФон E2E Тариф» добавлен — он уже на витрине')).toBeVisible();

    await page.goto('/tariffs');
    await page.locator('#tariff-search').fill('E2E');
    await expect(page.getByRole('heading', { name: 'МегаФон E2E Тариф' })).toBeVisible();
    await expect(page.getByText('777 ₽', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Дополнительный E2E').first()).toBeVisible();
    await expect(page.getByText('+50 ₽', { exact: true }).first()).toBeVisible();

    await page.goto('/admin/tariffs');
    await page.getByLabel('Поиск тарифов').fill('E2E');
    await page.getByRole('switch', { name: 'Скрыть тариф МегаФон E2E Тариф' }).click();
    await expect(page.getByText('Тариф «МегаФон E2E Тариф» скрыт с витрины')).toBeVisible();

    await page.goto('/tariffs');
    await page.locator('#tariff-search').fill('E2E');
    await expect(page.getByText('Тарифы не нашлись')).toBeVisible();

    await page.goto('/admin/tariffs');
    await page.getByLabel('Поиск тарифов').fill('E2E');
    await page.getByRole('button', { name: 'Удалить тариф МегаФон E2E Тариф' }).click();
    const confirm = page.getByRole('dialog');
    await expect(confirm.getByRole('heading', { name: 'Удалить тариф?' })).toBeVisible();
    await confirm.getByRole('button', { name: 'Удалить тариф' }).click();
    await expect(page.getByText('Тариф «МегаФон E2E Тариф» удалён')).toBeVisible();

    await page.goto('/tariffs');
    await page.locator('#tariff-search').fill('E2E');
    await expect(page.getByText('Тарифы не нашлись')).toBeVisible();
  });
});

test.describe('Админка: заказы', () => {
  test('заказ с витрины виден в /admin/orders', async ({ page }) => {
    const { orderName } = await checkoutFromStorefront(page);

    await loginAsAdmin(page);
    await page.goto('/admin/orders');

    await expect(page.getByRole('heading', { name: 'Заказы' })).toBeVisible();
    await expect(page.getByText(orderName).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('+7 (999) 123-45-67').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('17 900 ₽').filter({ visible: true }).first()).toBeVisible();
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
    await expect(page.getByRole('heading', { name: 'Спасибо! Номер забронирован' })).toBeVisible();

    await loginAsAdmin(page);
    await page.goto('/admin/orders');
    await expect(page.getByText('Пётр E2E').filter({ visible: true }).first()).toBeVisible();
  });
});
