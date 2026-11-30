import { expect, test } from './fixtures';
import { numberCardDetailsButtons } from './helpers';

const found = (count: number, word: string) => `Найдено ${count} ${word}`;

test.describe('Каталог номеров', () => {
  test('счётчик «Найдено N» реагирует на категорию', async ({ page }) => {
    await page.goto('/numbers');
    await expect(page.getByText(found(24, 'номера'), { exact: true })).toBeVisible();

    const categoryGroup = page.getByRole('group', { name: 'Категория номера' });
    await categoryGroup.getByRole('button', { name: 'Красивые' }).click();
    await expect(page.getByText(found(12, 'номеров'), { exact: true })).toBeVisible();
    await expect(categoryGroup.getByRole('button', { name: 'Красивые' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await categoryGroup.getByRole('button', { name: 'Зеркальные' }).click();
    await expect(page.getByText(found(7, 'номеров'), { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
    await expect(page.getByText(found(24, 'номера'), { exact: true })).toBeVisible();
  });

  test('фильтры формата, скидки и цены меняют выборку', async ({ page }) => {
    await page.goto('/numbers');
    const discountSwitch = page.locator('#discount-only');

    await discountSwitch.click();
    await expect(page.getByText(found(12, 'номеров'), { exact: true })).toBeVisible();

    const formatGroup = page.getByRole('group', { name: 'Формат получения' });
    await formatGroup.getByRole('button', { name: 'eSIM', exact: true }).click();
    await expect(page.getByText(found(8, 'номеров'), { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();

    // Диапазон цены: уменьшаем максимум на шаг PageDown (10 шагов по 100 ₽).
    const priceThumb = page.locator('#numbers-price [role="slider"]').nth(1);
    await priceThumb.click();
    await page.keyboard.press('PageDown');
    await expect(page.locator('#numbers-price [role="slider"]').nth(1)).toHaveAttribute(
      'aria-valuenow',
      '24000',
    );
    await expect(page.getByText(found(23, 'номера'), { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
    await expect(page.getByText(found(24, 'номера'), { exact: true })).toBeVisible();

    await page.locator('#numbers-search').fill('4444');
    await expect(page.getByText('Ничего не нашлось')).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    await expect(page.getByText(found(24, 'номера'), { exact: true })).toBeVisible();
  });

  test('сортировка меняет порядок карточек', async ({ page }) => {
    await page.goto('/numbers');
    const firstCard = numberCardDetailsButtons(page).first();
    await expect(firstCard).toHaveAttribute('aria-label', /\+7/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'Сначала дешёвые' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /924 208-73-61/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'Сначала дорогие' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /925 777-77-77/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'По размеру скидки' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /933 300-33-00/);
  });

  test('«Показать ещё» увеличивает список до всего каталога', async ({ page }) => {
    await page.goto('/numbers');
    await expect(numberCardDetailsButtons(page)).toHaveCount(12);

    await page.getByRole('button', { name: /Показать ещё/ }).click();
    await expect(numberCardDetailsButtons(page)).toHaveCount(24);
    await expect(page.getByText('Показано 24 из 24')).toHaveCount(0);
  });

  test('сброс фильтров убирает чипы и возвращает весь каталог', async ({ page }) => {
    await page.goto('/numbers');
    await page
      .getByRole('group', { name: 'Категория номера' })
      .getByRole('button', { name: 'Простые' })
      .click();
    await page.locator('#discount-only').click();

    await expect(page.getByRole('button', { name: /^Убрать фильтр:/ }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();

    await expect(page.getByRole('button', { name: /^Убрать фильтр:/ })).toHaveCount(0);
    await expect(page.getByText(found(24, 'номера'), { exact: true })).toBeVisible();
  });
});
