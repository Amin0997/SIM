import { expect, test } from './fixtures';
import {
  addNumberToCart,
  headerCartButton,
  readFoundCount,
  tariffCardDetailsButtons,
} from './helpers';

/**
 * Тарифы. Данные приходят с сервера, поэтому количество проверяем относительно
 * того, что реально вернул API, а не относительно сидов (в БД могут быть
 * тарифы, созданные админкой/e2e других агентов).
 */
test.describe('Тарифы', () => {
  test('каталог тарифов грузится из API и ищется по названию', async ({ page }) => {
    await page.goto('/tariffs');
    await expect(tariffCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);
    expect(total).toBeGreaterThan(0);
    await expect(tariffCardDetailsButtons(page)).toHaveCount(Math.min(total, 50));

    await page.locator('#tariff-search').fill('роутер');
    await expect(page.getByText('Найдено 1 тариф', { exact: true })).toBeVisible();
    await expect(tariffCardDetailsButtons(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'МегаФон Для роутера' })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    expect(await readFoundCount(page)).toBe(total);
    await expect(page.locator('#tariff-search')).toHaveValue('');
  });

  test('фильтр «для чего» сужает линейку, сортировка без популярности', async ({ page }) => {
    await page.goto('/tariffs');
    await expect(tariffCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);

    // Фильтра формата получения больше нет.
    await expect(page.getByRole('group', { name: 'Формат получения' })).toHaveCount(0);

    await page
      .getByRole('group', { name: 'Тип тарифа' })
      .getByRole('button', { name: 'Звонки' })
      .click();
    const calls = await readFoundCount(page);
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThan(total);

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    expect(await readFoundCount(page)).toBe(total);

    await page.locator('#tariff-sort').click();
    await expect(page.getByRole('option', { name: 'По популярности' })).toHaveCount(0);
    await page.getByRole('option', { name: 'По цене ↑' }).click();
    await expect(page.getByRole('heading', { name: 'МегаФон Детский' }).first()).toBeVisible();
  });

  test('«Подробнее» открывает sheet тарифа, из него можно добавить в корзину', async ({
    page,
  }) => {
    await page.goto('/tariffs');
    await page.getByRole('button', { name: 'Подробнее о тарифе МегаФон Лайт' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'МегаФон Лайт' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Пакеты' })).toBeVisible();
    await expect(dialog.getByText('Интернет: 8 ГБ')).toBeVisible();

    await dialog.getByRole('button', { name: 'Добавить тариф МегаФон Лайт в корзину' }).click();
    await expect(page.getByText('Тариф добавлен в корзину')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(headerCartButton(page)).toHaveAttribute('aria-label', 'Корзина, товаров: 1');
  });

  test('панель выбранного номера появляется после добавления номера', async ({ page }) => {
    await page.goto('/tariffs');
    await expect(page.getByText('Сначала выберите номер')).toBeVisible();

    await addNumberToCart(page, '9999');
    await page.goto('/tariffs');

    await expect(page.getByText('Шаг 1 · выбранный номер', { exact: false })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('+7 925 999-99-99')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Выбрать другой' })).toBeVisible();
  });
});
