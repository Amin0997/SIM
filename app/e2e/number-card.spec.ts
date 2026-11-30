import { expect, test } from './fixtures';
import { headerCartButton, numberCardDetailsButtons } from './helpers';

test.describe('Карточка номера', () => {
  test('«Подробнее» открывает sheet с характеристиками, Esc закрывает', async ({ page }) => {
    await page.goto('/numbers');
    await numberCardDetailsButtons(page).first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Характеристики' })).toBeVisible();
    await expect(dialog.getByText('Оператор')).toBeVisible();
    await expect(dialog.getByText('МегаФон', { exact: true }).first()).toBeVisible();
    await expect(dialog.getByText('Последние 4 цифры')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'В корзину' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('«В корзину» добавляет номер: бейдж в шапке и тост', async ({ page }) => {
    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('9999');

    const addButton = page.getByRole('button', { name: 'Добавить номер +7 925 999-99-99 в корзину' });
    await addButton.click();

    await expect(page.getByText('Номер добавлен в корзину')).toBeVisible();
    await expect(headerCartButton(page)).toHaveAttribute('aria-label', 'Корзина, товаров: 1');
    await expect(
      page.getByRole('button', { name: '+7 925 999-99-99 уже в корзине, открыть корзину' }),
    ).toBeVisible();
  });

  test('повторный клик по «В корзине» открывает корзину', async ({ page }) => {
    await page.goto('/numbers');
    await page.locator('#numbers-search').fill('9999');
    await page.getByRole('button', { name: 'Добавить номер +7 925 999-99-99 в корзину' }).click();

    await page
      .getByRole('button', { name: '+7 925 999-99-99 уже в корзине, открыть корзину' })
      .click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('+7 925 999-99-99')).toBeVisible();
  });
});
