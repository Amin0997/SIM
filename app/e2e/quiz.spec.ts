import { expect, test } from './fixtures';
import { headerCartButton } from './helpers';

test.describe('Квиз «Подобрать тариф»', () => {
  test('3 шага -> рекомендация с ценой -> товар в корзине', async ({ page }) => {
    await page.goto('/tariffs');
    await expect(page.getByRole('heading', { name: 'Подберём тариф за три вопроса' })).toBeVisible();
    await expect(page.getByText('Шаг 1 из 3')).toBeVisible();

    await page.getByRole('button', { name: /Звонки и сообщения/ }).click();
    await page.getByRole('button', { name: 'Далее' }).click();
    await expect(page.getByText('Шаг 2 из 3')).toBeVisible();

    await page.getByRole('button', { name: /15–40 ГБ/ }).click();
    await page.getByRole('button', { name: 'Далее' }).click();
    await expect(page.getByText('Шаг 3 из 3')).toBeVisible();

    await page.getByRole('button', { name: /400–800 минут/ }).click();
    await page.getByRole('button', { name: 'Показать рекомендацию' }).click();

    await expect(page.getByText('Рекомендуем', { exact: true })).toBeVisible();
    const quiz = page.locator('#quiz');
    const recommendedName = (await quiz.getByRole('heading', { level: 3 }).textContent())?.trim() ?? '';
    expect(recommendedName.length).toBeGreaterThan(0);
    await expect(quiz.getByText(/₽/).first()).toBeVisible();

    await quiz.getByRole('button', { name: 'Добавить в корзину' }).click();
    await expect(page.getByText('Тариф добавлен в корзину')).toBeVisible();
    await expect(headerCartButton(page)).toHaveAttribute('aria-label', 'Корзина, товаров: 1');

    await headerCartButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(recommendedName)).toBeVisible();
  });
});
