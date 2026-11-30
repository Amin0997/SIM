import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Имя текущего проекта ('desktop' | 'mobile'). */
export function isMobileProject(): boolean {
  return test.info().project.name === 'mobile';
}

export function normalizeSpaces(value: string): string {
  return value.replace(/[\u00a0\u202f]/g, ' ');
}

/** «Найдено 24 номера» на витрине номеров. */
export function foundLabel(count: number, word: string): string {
  return `Найдено ${count} ${word}`;
}

/**
 * Читает текущее число найденных номеров из счётчика витрины.
 *
 * Каталог живёт на сервере (server/data/db.json), поэтому в БД могут быть
 * дополнительные номера из тестов других агентов. Тесты не должны зависеть от
 * точного количества сидов — сравниваем с тем, что реально пришло с API.
 */
export async function readFoundCount(page: Page): Promise<number> {
  const counter = page.getByText(/^Найдено\s+\d+/).first();
  await expect(counter).toBeVisible();
  const text = await counter.innerText();
  const match = /(\d+)/.exec(normalizeSpaces(text));
  return match ? Number.parseInt(match[1] ?? '0', 10) : 0;
}

/** Основная навигация витрины (desktop) / нижние табы (mobile). */
export function siteNav(page: Page): Locator {
  return page.getByRole('navigation', {
    name: isMobileProject() ? 'Мобильная навигация' : 'Основная навигация',
  });
}

/** Кнопка корзины в шапке (на мобильных есть ещё кнопка в нижних табах). */
export function headerCartButton(page: Page): Locator {
  return page.locator('header').getByRole('button', { name: /Корзина/ });
}

export function numberCardDetailsButtons(page: Page): Locator {
  return page.getByRole('button', { name: /^Подробнее о номере/ });
}

export function tariffCardDetailsButtons(page: Page): Locator {
  return page.getByRole('button', { name: /^Подробнее о тарифе/ });
}

/**
 * Вход в админку паролем 'admin'.
 * Пароль проверяет сервер: нужен запущенный бэкенд (cd server && npm run dev),
 * Vite проксирует /api на http://localhost:4001.
 */
export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/admin');
  await page.evaluate(() => window.localStorage.removeItem('megaton:token'));
  await page.reload();
  await page.locator('#admin-password').fill('admin');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible({ timeout: 20_000 });
}

/** Открыть drawer корзины кнопкой в шапке. */
export async function openCartFromHeader(page: Page): Promise<Locator> {
  await headerCartButton(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Добавить номер в корзину с витрины по поисковой строке цифр. */
export async function addNumberToCart(page: Page, digits: string): Promise<string> {
  await page.goto('/numbers');
  await page.locator('#numbers-search').fill(digits);
  const addButton = page.getByRole('button', { name: /^Добавить номер .* в корзину/ }).first();
  await expect(addButton).toBeVisible({ timeout: 20_000 });
  const label = (await addButton.getAttribute('aria-label')) ?? '';
  await addButton.click();
  await expect(page.getByRole('button', { name: /уже в корзине/ }).first()).toBeVisible();
  return label;
}

/** Добавить тариф по точному названию. */
export async function addTariffToCart(page: Page, name: string): Promise<void> {
  await page.goto('/tariffs');
  await page.getByRole('button', { name: `Добавить тариф ${name} в корзину` }).click();
}

interface CheckoutData {
  name: string;
  phoneDigits?: string;
  email: string;
  city: string;
  agree?: boolean;
}

/** Заполнить форму оформления заказа (поля по id, город — Radix Select). */
export async function fillCheckoutForm(page: Page, data: CheckoutData): Promise<void> {
  await page.locator('#checkout-name').fill(data.name);
  await page.locator('#checkout-phone').fill(data.phoneDigits ?? '9991234567');
  await page.locator('#checkout-email').fill(data.email);
  await page.locator('#checkout-city').click();
  await page.getByRole('option', { name: data.city, exact: true }).click();
  if (data.agree !== false) {
    await page.getByRole('checkbox').check();
  }
}

/** Полный сценарий оформления заказа с витрины (заказ создаёт сервер). */
export async function checkoutFromStorefront(
  page: Page,
  digits = '9999',
): Promise<{ orderName: string; orderId: string }> {
  await addNumberToCart(page, digits);
  await page.goto('/checkout');
  const orderName = 'Иван E2E';
  await fillCheckoutForm(page, {
    name: orderName,
    email: 'ivan.e2e@example.com',
    city: 'Москва',
  });
  await page.getByRole('button', { name: 'Оформить заказ' }).click();
  await expect(page.getByRole('heading', { name: 'Спасибо! Номер забронирован' })).toBeVisible({
    timeout: 20_000,
  });
  const orderIdLabel = await page.locator('main').getByText(/Номер заказа:/).first().innerText();
  const orderId = /MT-[A-Z0-9]+/.exec(orderIdLabel)?.[0] ?? '';
  return { orderName, orderId };
}

/** Проверка отсутствия горизонтального скролла. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth, `scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth}`).toBeLessThanOrEqual(
    metrics.clientWidth + 1,
  );
}
