import { expect, test } from './fixtures';
import { expectNoHorizontalScroll } from './helpers';

test.describe('Desktop-лейаут', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), 'Только desktop проект');

  test('в шапке 5 разделов и телефон, мобильные табы скрыты', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Основная навигация' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('link')).toHaveCount(5);
    await expect(page.getByRole('link', { name: '+7 938 311-11-38' }).first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Мобильная навигация' })).toBeHidden();
  });

  test('нет горизонтального скролла на 1440 и 1024', async ({ page }) => {
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/numbers', '/tariffs', '/how', '/faq', '/checkout']) {
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await expectNoHorizontalScroll(page);
      }
    }
  });

  test('клавиатурный фокус виден (focus-visible)', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement)) return null;
      const style = window.getComputedStyle(element);
      return {
        tag: element.tagName,
        outlineWidth: style.outlineWidth,
        outlineStyle: style.outlineStyle,
      };
    });
    expect(outline).not.toBeNull();
    if (outline) {
      expect(outline.outlineStyle).toBe('solid');
      expect(Number.parseFloat(outline.outlineWidth)).toBeGreaterThanOrEqual(2);
    }
  });

  test('hover карточки номера поднимает её (микроанимация)', async ({ page }) => {
    await page.goto('/numbers');
    const details = page.getByRole('button', { name: /^Подробнее о номере/ }).first();
    const card = details.locator('xpath=ancestor::div[contains(@class, "group")][1]');
    await card.scrollIntoViewIfNeeded();
    const boxBefore = await card.boundingBox();
    await details.hover();
    await expect
      .poll(async () => (await card.boundingBox())?.y)
      .toBeLessThan((boxBefore?.y ?? 0) - 1);
  });
});
