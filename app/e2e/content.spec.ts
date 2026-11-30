import { expect, test } from './fixtures';

const STOREFRONT_PAGES = ['/', '/numbers', '/tariffs', '/how', '/faq'] as const;

const FORBIDDEN_PHRASES = [
  'свободных номеров',
  'Популярные номера',
  'Пройти квиз',
  'МегаФон Салон',
] as const;

const OTHER_OPERATORS = ['МТС', 'Билайн', 'Tele2', 'Тинькофф', 'Yota'] as const;

test.describe('Контент и бренд', () => {
  test('бренд MegaTon + маленький sim и корректный title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/MegaTon sim/);
    const brand = page.locator('header').getByRole('link', { name: /MegaTon/i });
    await expect(brand).toBeVisible();
    await expect(brand).toContainText('MegaTon');
    await expect(brand).toContainText('sim');
  });

  test('нет запрещённых блоков (счётчики, популярные, квиз-кнопка, чужой бренд)', async ({
    page,
  }) => {
    for (const path of STOREFRONT_PAGES) {
      await page.goto(path);
      const text = await page.locator('body').innerText();
      for (const phrase of FORBIDDEN_PHRASES) {
        expect(text, `${path}: не должно быть «${phrase}»`).not.toContain(phrase);
      }
    }
  });

  test('в данных и фильтрах только оператор МегаФон', async ({ page }) => {
    for (const path of STOREFRONT_PAGES) {
      await page.goto(path);
      const text = await page.locator('body').innerText();
      for (const operator of OTHER_OPERATORS) {
        expect(text, `${path}: не должно быть оператора «${operator}»`).not.toContain(operator);
      }
    }
  });

  test('prefers-reduced-motion: контент виден, анимации отключены', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Номер, который легко запомнить' }),
    ).toBeVisible();
    await expect(page.locator('#finder')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Три шага — и вы на связи' }).first()).toBeVisible();

    await page.goto('/numbers');
    await expect(page.getByRole('button', { name: /^Подробнее о номере/ }).first()).toBeVisible();

    const durations = await page.evaluate(() => {
      const element = document.querySelector('main > div');
      if (!element) return null;
      const style = window.getComputedStyle(element);
      return {
        transition: style.transitionDuration,
        scroll: window.getComputedStyle(document.documentElement).scrollBehavior,
      };
    });
    expect(durations).not.toBeNull();
    if (durations) {
      const seconds = Number.parseFloat(durations.transition) || 0;
      expect(seconds).toBeLessThanOrEqual(1);
      expect(durations.scroll).toBe('auto');
    }
  });
});
