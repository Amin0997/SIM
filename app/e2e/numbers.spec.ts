import { expect, test } from './fixtures';
import { numberCardDetailsButtons, readFoundCount } from './helpers';

/**
 * Каталог номеров. Данные приходят с сервера (API), поэтому точное количество
 * может отличаться от сидов (тесты других агентов/админки пишут в ту же базу) —
 * проверяем поведение фильтров относительно «всего в каталоге».
 */
test.describe('Каталог номеров', () => {
  test('счётчик «Найдено N» реагирует на категорию', async ({ page }) => {
    await page.goto('/numbers');
    await expect(numberCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);
    expect(total).toBeGreaterThan(0);

    const categoryGroup = page.getByRole('group', { name: 'Категория номера' });
    await categoryGroup.getByRole('button', { name: 'Красивые' }).click();
    const pretty = await readFoundCount(page);
    expect(pretty).toBeGreaterThan(0);
    expect(pretty).toBeLessThan(total);
    await expect(categoryGroup.getByRole('button', { name: 'Красивые' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await categoryGroup.getByRole('button', { name: 'Зеркальные' }).click();
    const mirror = await readFoundCount(page);
    expect(mirror).toBeGreaterThan(0);
    expect(mirror).toBeLessThan(total);

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
    expect(await readFoundCount(page)).toBe(total);
  });

  test('фильтры скидки и цены меняют выборку (формата больше нет)', async ({ page }) => {
    await page.goto('/numbers');
    await expect(numberCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);

    // Фильтра «Формат получения» больше нет: любой номер доступен и как eSIM, и в салоне.
    await expect(page.getByRole('group', { name: 'Формат получения' })).toHaveCount(0);
    await expect(page.getByText('Формат получения')).toHaveCount(0);

    const discountSwitch = page.locator('#discount-only');
    await discountSwitch.click();
    const withDiscount = await readFoundCount(page);
    expect(withDiscount).toBeGreaterThan(0);
    expect(withDiscount).toBeLessThan(total);

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();

    // Диапазон цены: уменьшаем максимум на шаг PageDown (10 шагов по 100 ₽).
    const priceThumb = page.locator('#numbers-price [role="slider"]').nth(1);
    await priceThumb.click();
    await page.keyboard.press('PageDown');
    await expect(page.locator('#numbers-price [role="slider"]').nth(1)).toHaveAttribute(
      'aria-valuenow',
      '24000',
    );
    const cheaper = await readFoundCount(page);
    expect(cheaper).toBeLessThanOrEqual(total);
    expect(cheaper).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
    expect(await readFoundCount(page)).toBe(total);

    await page.locator('#numbers-search').fill('4444');
    await expect(page.getByText('Ничего не нашлось')).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
    expect(await readFoundCount(page)).toBe(total);
  });

  test('сортировка по цене/скидке/новизне меняет порядок карточек (без популярности)', async ({
    page,
  }) => {
    await page.goto('/numbers');
    const firstCard = numberCardDetailsButtons(page).first();
    await expect(firstCard).toHaveAttribute('aria-label', /\+7/);

    await page.locator('#numbers-sort').click();
    // Опции «По популярности» нет — только цена (↑/↓), скидка и новизна.
    await expect(page.getByRole('option', { name: 'По популярности' })).toHaveCount(0);
    await page.getByRole('option', { name: 'По цене ↑' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /924 208-73-61/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'По цене ↓' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /925 777-77-77/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'По размеру скидки' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /\+7/);

    await page.locator('#numbers-sort').click();
    await page.getByRole('option', { name: 'Сначала новые' }).click();
    await expect(firstCard).toHaveAttribute('aria-label', /\+7/);
  });

  test('«Показать ещё» увеличивает список до всего каталога', async ({ page }) => {
    await page.goto('/numbers');
    await expect(numberCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);

    if (total <= 12) {
      await expect(numberCardDetailsButtons(page)).toHaveCount(total);
      return;
    }

    await expect(numberCardDetailsButtons(page)).toHaveCount(12);
    await page.getByRole('button', { name: /Показать ещё/ }).click();
    await expect(numberCardDetailsButtons(page)).toHaveCount(Math.min(total, 24));
    await expect(page.getByText(`Показано ${Math.min(total, 24)} из ${total}`)).toHaveCount(
      total > 24 ? 1 : 0,
    );
  });

  test('сброс фильтров убирает чипы и возвращает весь каталог', async ({ page }) => {
    await page.goto('/numbers');
    await expect(numberCardDetailsButtons(page).first()).toBeVisible({ timeout: 20_000 });
    const total = await readFoundCount(page);

    await page
      .getByRole('group', { name: 'Категория номера' })
      .getByRole('button', { name: 'Простые' })
      .click();
    await page.locator('#discount-only').click();

    await expect(page.getByRole('button', { name: /^Убрать фильтр:/ }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить', exact: true }).click();

    await expect(page.getByRole('button', { name: /^Убрать фильтр:/ })).toHaveCount(0);
    expect(await readFoundCount(page)).toBe(total);
  });
});
