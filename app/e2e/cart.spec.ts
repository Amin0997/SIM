import { expect, test } from './fixtures';
import {
  addNumberToCart,
  addTariffToCart,
  headerCartButton,
  openCartFromHeader,
} from './helpers';

test.describe('Корзина', () => {
  test('пустая корзина показывает empty state', async ({ page }) => {
    await page.goto('/');
    const dialog = await openCartFromHeader(page);

    await expect(dialog.getByText('Корзина пуста')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Перейти к номерам' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('qty тарифа +/- меняет итоговую сумму', async ({ page }) => {
    await addTariffToCart(page, 'МегаФон Лайт');
    const dialog = await openCartFromHeader(page);

    await expect(dialog.getByText('МегаФон Лайт')).toBeVisible();
    await expect(dialog.getByText('350 ₽', { exact: true }).first()).toBeVisible();
    await expect(dialog.getByText('Итого')).toBeVisible();

    await dialog.getByRole('button', { name: 'Увеличить количество' }).click();
    await expect(dialog.getByText('700 ₽', { exact: true }).first()).toBeVisible();

    await dialog.getByRole('button', { name: 'Уменьшить количество' }).click();
    await expect(dialog.getByText('700 ₽', { exact: true })).toHaveCount(0);
  });

  test('удаление товара очищает корзину', async ({ page }) => {
    await addTariffToCart(page, 'МегаФон Лайт');
    const dialog = await openCartFromHeader(page);

    await dialog.getByRole('button', { name: 'Удалить МегаФон Лайт из корзины' }).click();
    await expect(dialog.getByText('Корзина пуста')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(headerCartButton(page)).toHaveAttribute('aria-label', 'Корзина');
  });

  test('номер в корзине показан без степпера количества', async ({ page }) => {
    await addNumberToCart(page, '9999');
    const dialog = await openCartFromHeader(page);

    await expect(dialog.getByText('+7 925 999-99-99')).toBeVisible();
    await expect(dialog.getByText('Красивые · номер МегаФона')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Увеличить количество' })).toHaveCount(0);
  });
});
