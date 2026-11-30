import { expect, test } from './fixtures';

const FINDER = '#finder';

test.describe('Главная: подбор номера', () => {
  test('поиск «777» показывает результаты и подсвечивает совпадения', async ({ page }) => {
    await page.goto('/');
    const finder = page.locator(FINDER);
    await finder.locator('#finder-query').fill('777');

    await expect(finder.getByRole('heading', { name: /Найдено 2 номера/ })).toBeVisible();

    const marks = finder.locator('mark');
    await expect(marks.first()).toBeVisible();
    const markedText = (await marks.allInnerTexts()).join(' ');
    expect(markedText).toContain('777');
    await expect(finder.getByText('+7 925 777-77-77')).toBeVisible();
  });

  test('OTP-поле по цифрам фильтрует по последним 4 цифрам', async ({ page }) => {
    await page.goto('/');
    const finder = page.locator(FINDER);

    for (const [index, digit] of ['7', '7', '7', '7'].entries()) {
      await finder.getByLabel(`Цифра ${index + 1} из 4`).fill(digit);
    }

    await expect(finder.getByRole('heading', { name: /Найдено 1 номер/ })).toBeVisible();
    await expect(finder.getByText('+7 925 777-77-77')).toBeVisible();
    await expect(finder.getByRole('button', { name: 'Сбросить' })).toBeVisible();
  });

  test('чип «777» подставляет значение в поиск', async ({ page }) => {
    await page.goto('/');
    const finder = page.locator(FINDER);

    const chip = finder.getByRole('button', { name: '777', exact: true });
    await chip.click();

    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(finder.locator('#finder-query')).toHaveValue('777');
    await expect(finder.getByRole('heading', { name: /Найдено 2 номера/ })).toBeVisible();
  });

  test('несуществующая комбинация цифр показывает empty state и сбрасывается', async ({ page }) => {
    await page.goto('/');
    const finder = page.locator(FINDER);

    for (const [index, digit] of ['4', '4', '4', '4'].entries()) {
      await finder.getByLabel(`Цифра ${index + 1} из 4`).fill(digit);
    }

    await expect(finder.getByText('Таких номеров пока нет')).toBeVisible();
    await finder.getByRole('button', { name: 'Сбросить подбор' }).click();
    await expect(finder.getByRole('heading', { name: 'Номера, с которых легко начать' })).toBeVisible();
  });

  test('CTA героя ведёт в каталог номеров', async ({ page }) => {
    await page.goto('/');
    await page
      .locator('main')
      .getByRole('link', { name: 'Выбрать номер' })
      .first()
      .click();
    await expect(page).toHaveURL(/\/numbers$/);
  });
});

