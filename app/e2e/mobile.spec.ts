import { expect, test } from './fixtures';
import { addNumberToCart, expectNoHorizontalScroll } from './helpers';

test.describe('Мобильные табы и адаптив', () => {
  test.skip(({ isMobile }) => !isMobile, 'Только мобильный проект');

  test('нижние табы: 5 целей, активный пункт, размеры от 44px', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Мобильная навигация' });
    await expect(nav).toBeVisible();

    await expect(nav.getByRole('link')).toHaveCount(4);
    await expect(nav.getByRole('button')).toHaveCount(1);
    await expect(nav.getByRole('link', { name: 'Главная' })).toHaveAttribute('aria-current', 'page');

    const targets = [
      ...(await nav.getByRole('link').all()),
      ...(await nav.getByRole('button').all()),
    ];
    for (const target of targets) {
      const box = await target.boundingBox();
      expect(box, 'у каждого таба есть bounding box').not.toBeNull();
      if (box) {
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
    }

    await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeHidden();
  });

  test('переключение страниц нижними табами', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Мобильная навигация' });
    await page.goto('/');

    await nav.getByRole('link', { name: 'Номера' }).click();
    await expect(page).toHaveURL(/\/numbers$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Номера МегаФона' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Номера' })).toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'Тарифы' }).click();
    await expect(page).toHaveURL(/\/tariffs$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Тарифы МегаФона к вашему номеру' }),
    ).toBeVisible();

    await nav.getByRole('link', { name: 'Помощь' }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Отвечаем простыми словами' })).toBeVisible();

    await nav.getByRole('link', { name: 'Главная' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Номер, который легко запомнить' }),
    ).toBeVisible();
  });

  test('корзина открывается из нижнего таба и показывает товар', async ({ page }) => {
    await addNumberToCart(page, '9999');
    await page.goto('/');

    const nav = page.getByRole('navigation', { name: 'Мобильная навигация' });
    const cartTab = nav.getByRole('button', { name: /Корзина, товаров: 1/ });
    await expect(cartTab).toBeVisible();
    await cartTab.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('+7 925 999-99-99')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Оформить' })).toBeVisible();
  });

  test('нет горизонтального скролла на всех страницах витрины', async ({ page }) => {
    for (const path of ['/', '/numbers', '/tariffs', '/how', '/faq', '/checkout']) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  });

  test('футер не перекрыт нижними табами', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Мобильная навигация' });
    const lastFooterLine = page.locator('footer p').last();
    await lastFooterLine.scrollIntoViewIfNeeded();

    const navBox = await nav.boundingBox();
    const footerBox = await lastFooterLine.boundingBox();
    expect(navBox).not.toBeNull();
    expect(footerBox).not.toBeNull();
    if (navBox && footerBox) {
      expect(footerBox.y + footerBox.height).toBeLessThanOrEqual(navBox.y + 1);
    }
  });
});
