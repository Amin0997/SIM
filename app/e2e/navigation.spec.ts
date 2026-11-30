import { expect, test } from './fixtures';
import { isMobileProject, siteNav } from './helpers';

const SECTIONS = [
  { path: '/', label: 'Главная', mobileLabel: 'Главная', heading: 'Номер, который легко запомнить' },
  { path: '/numbers', label: 'Номера', mobileLabel: 'Номера', heading: 'Номера МегаФона' },
  {
    path: '/tariffs',
    label: 'Тарифы',
    mobileLabel: 'Тарифы',
    heading: 'Тарифы МегаФона к вашему номеру',
  },
  {
    path: '/how',
    label: 'Как это работает',
    mobileLabel: null,
    heading: 'Три шага — и вы на связи',
  },
  { path: '/faq', label: 'Вопросы', mobileLabel: 'Помощь', heading: 'Отвечаем простыми словами' },
] as const;

test.describe('Навигация', () => {
  test('все 5 разделов открываются, активный пункт помечен', async ({ page }) => {
    const mobile = isMobileProject();

    for (const section of SECTIONS) {
      const label = mobile ? section.mobileLabel : section.label;
      if (!label) continue;

      await page.goto(section.path);
      await expect(page.getByRole('heading', { level: 1, name: section.heading })).toBeVisible();

      const activeLink = siteNav(page).getByRole('link', { name: label, exact: true });
      await expect(activeLink).toHaveAttribute('aria-current', 'page');
    }
  });

  test('ссылки из футера ведут в разделы каталога', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');

    await footer.getByRole('link', { name: 'Номера МегаФона' }).click();
    await expect(page).toHaveURL(/\/numbers$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Номера МегаФона' })).toBeVisible();

    await footer
      .getByRole('navigation', { name: 'Каталог' })
      .getByRole('link', { name: 'Тарифы', exact: true })
      .click();
    await expect(page).toHaveURL(/\/tariffs$/);

    await footer.getByRole('link', { name: 'Вопросы и ответы' }).click();
    await expect(page).toHaveURL(/\/faq$/);
  });

  test('логотип MegaTon sim ведёт на главную', async ({ page }) => {
    await page.goto('/numbers');
    const brand = page.getByRole('link', { name: /MegaTon/i }).first();
    await expect(brand).toBeVisible();
    await expect(brand).toContainText('MegaTon');
    await expect(brand).toContainText('sim');
    await brand.click();
    await expect(page).toHaveURL(/\/$/);
  });
});
