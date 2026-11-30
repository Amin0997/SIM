import { expect, test } from './fixtures';
import { addNumberToCart, headerCartButton, tariffCardDetailsButtons } from './helpers';

const found = (count: number, word: string) => `Найдено ${count} ${word}`;

test.describe('Тарифы', () => {
  test('каталог 12 тарифов и поиск по названию', async ({ page }) => {
    await page.goto('/tariffs');
    await expect(tariffCardDetailsButtons(page)).toHaveCount(12);
    await expect(page.getByText(found(12, 'тарифов'), { exact: true })).toBeVisible();

    await page.locator('#tariff-search').fill('роутер');
    await expect(page.getByText(found(1, 'тариф'), { exact: true })).toBeVisible();
    await expect(tariffCardDetailsButtons(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'МегаФон Для роутера' })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    await expect(tariffCardDetailsButtons(page)).toHaveCount(12);
    await expect(page.locator('#tariff-search')).toHaveValue('');
  });

  test('фильтры «для чего» и «формат» сужают линейку', async ({ page }) => {
    await page.goto('/tariffs');

    await page
      .getByRole('group', { name: 'Тип тарифа' })
      .getByRole('button', { name: 'Звонки' })
      .click();
    await expect(page.getByText(found(8, 'тарифов'), { exact: true })).toBeVisible();

    await page
      .getByRole('group', { name: 'Формат получения' })
      .getByRole('button', { name: 'eSIM', exact: true })
      .click();
    await expect(page.getByText(found(6, 'тарифов'), { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    await expect(page.getByText(found(12, 'тарифов'), { exact: true })).toBeVisible();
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

    await expect(page.getByText('Шаг 1 · выбранный номер')).toBeVisible();
    await expect(page.getByText('+7 925 999-99-99')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Выбрать другой' })).toBeVisible();
  });
});
