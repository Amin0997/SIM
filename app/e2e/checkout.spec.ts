import { expect, test } from './fixtures';
import { addNumberToCart, fillCheckoutForm, headerCartButton } from './helpers';

/**
 * Оформление заказа. Заказ создаёт сервер (POST /api/orders): он сам считает
 * цены и сумму и возвращает номер вида MT-XXXX — он показывается на экране
 * успеха и появляется в админке.
 */
test.describe('Checkout', () => {
  test('пустая корзина показывает empty state', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { level: 1, name: 'Оформление заказа' })).toBeVisible();
    await expect(page.getByText('В корзине пока пусто')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Выбрать номер' })).toBeVisible();
  });

  test('валидация: обязательные поля, телефон, e-mail и согласие', async ({ page }) => {
    await addNumberToCart(page, '9999');
    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Оформить заказ' }).click();

    await expect(page.getByText('Укажите имя — минимум 2 символа')).toBeVisible();
    await expect(page.getByText('Введите телефон полностью: +7 (999) 123-45-67')).toBeVisible();
    await expect(page.getByText('Укажите e-mail', { exact: true })).toBeVisible();
    await expect(page.locator('p[role="alert"]', { hasText: 'Выберите город' })).toBeVisible();
    await expect(page.getByText('Подтвердите согласие с офертой')).toBeVisible();

    await page.locator('#checkout-name').fill('И');
    await page.locator('#checkout-phone').fill('123');
    await page.locator('#checkout-email').fill('bad-email');
    await page.getByRole('button', { name: 'Оформить заказ' }).click();

    await expect(page.getByText('Проверьте e-mail: например, name@example.com')).toBeVisible();
    await expect(page.getByText('Введите телефон полностью: +7 (999) 123-45-67')).toBeVisible();
  });

  test('успешное оформление: заказ с сервера и очищенная корзина', async ({ page }) => {
    await addNumberToCart(page, '9999');
    await page.goto('/checkout');

    await fillCheckoutForm(page, {
      name: 'Иван E2E',
      email: 'ivan.e2e@example.com',
      city: 'Москва',
    });
    await page.getByRole('button', { name: 'Оформить заказ' }).click();

    await expect(page.getByRole('heading', { name: 'Спасибо! Номер забронирован' })).toBeVisible({
      timeout: 20_000,
    });
    // Номер заказа присваивает сервер (MT-XXXX), а не браузер.
    await expect(page.locator('main').getByText(/Номер заказа:\s*MT-[A-Z0-9]{3,}/)).toBeVisible();
    await expect(page.getByText('ivan.e2e@example.com').first()).toBeVisible();
    await expect(page.getByText(/17\s*900\s*₽/).first()).toBeVisible();
    await expect(headerCartButton(page)).toHaveAttribute('aria-label', 'Корзина');

    await page.goto('/checkout');
    await expect(page.getByText('В корзине пока пусто')).toBeVisible();
  });
});
