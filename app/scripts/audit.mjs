import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * UI/UX-аудит MegaTon: скриншоты страниц на 1440/1024/768/390 + метрики
 * (горизонтальный скролл, tap-таргеты, длинные transition/animation, мелкий текст).
 * Запуск: node scripts/audit.mjs  (dev-сервер на 5180 уже запущен)
 */
const BASE = 'http://localhost:5180';
const OUT = 'screenshots/audit';

const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '1024', width: 1024, height: 900 },
  { name: '768', width: 768, height: 900 },
  { name: '390', width: 390, height: 844 },
];

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'numbers', path: '/numbers' },
  { name: 'tariffs', path: '/tariffs' },
  { name: 'how', path: '/how' },
  { name: 'faq', path: '/faq' },
  { name: 'checkout-empty', path: '/checkout' },
  { name: 'notfound', path: '/unknown-page' },
];

const ADMIN_PAGES = [
  { name: 'dashboard', path: '/admin' },
  { name: 'admin-numbers', path: '/admin/numbers' },
  { name: 'admin-number-new', path: '/admin/numbers/new' },
  { name: 'admin-tariffs', path: '/admin/tariffs' },
  { name: 'admin-orders', path: '/admin/orders' },
  { name: 'admin-settings', path: '/admin/settings' },
];

/** Прогреваем whileInView-анимации: прокручиваем страницу вниз и обратно. */
async function warmUpAnimations(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.round(window.innerHeight * 0.6);
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
}

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const all = [];

for (const viewport of VIEWPORTS) {
  const dir = `${OUT}/${viewport.name}`;
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.removeItem('megaton:v1'));

  for (const item of PAGES) {
    await page.goto(`${BASE}${item.path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    if (item.name !== 'checkout-empty' && item.name !== 'notfound') {
      await warmUpAnimations(page);
    }
    await page.screenshot({ path: `${dir}/${item.name}.png`, fullPage: true });
    const metrics = await page.evaluate(() => {
      const visible = (element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          Number(style.opacity) > 0
        );
      };
      const selectors = 'a[href], button, input, select, textarea, [role="button"], [role="switch"], [role="checkbox"], [role="slider"]';
      const smallTargets = [];
      for (const element of document.querySelectorAll(selectors)) {
        if (!visible(element)) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width < 44 || rect.height < 44) {
          const label =
            element.getAttribute('aria-label') ||
            element.textContent?.trim().slice(0, 40) ||
            element.tagName;
          smallTargets.push({
            label,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          });
        }
      }
      const slowTransitions = [];
      const longAnimations = [];
      for (const element of document.querySelectorAll('body *')) {
        if (!visible(element)) continue;
        const style = window.getComputedStyle(element);
        const durations = (value) =>
          value
            .split(',')
            .map((part) => Number.parseFloat(part) * (part.includes('ms') ? 0.001 : 1))
            .filter((number) => Number.isFinite(number));
        for (const duration of durations(style.transitionDuration)) {
          if (duration > 0.3) slowTransitions.push(Math.round(duration * 1000));
        }
        for (const duration of durations(style.animationDuration)) {
          if (duration > 0.3) longAnimations.push(Math.round(duration * 1000));
        }
      }
      const tinyText = [];
      for (const element of document.querySelectorAll('body *')) {
        if (!visible(element) || element.children.length > 0) continue;
        const size = Number.parseFloat(window.getComputedStyle(element).fontSize);
        if (size < 12 && element.textContent?.trim()) {
          tinyText.push(element.textContent.trim().slice(0, 30));
        }
      }
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        smallTargets: smallTargets.slice(0, 20),
        smallTargetsCount: smallTargets.length,
        slowTransitions: [...new Set(slowTransitions)],
        longAnimations: [...new Set(longAnimations)],
        tinyText: tinyText.slice(0, 12),
        tinyTextCount: tinyText.length,
      };
    });
    all.push({ viewport: viewport.name, page: item.name, ...metrics });
  }

  // Админка (после логина демо-паролем).
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${dir}/admin-login.png`, fullPage: true });
  await page.locator('#admin-password').fill('admin');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.waitForTimeout(400);
  for (const item of ADMIN_PAGES) {
    await page.goto(`${BASE}${item.path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${dir}/admin-${item.name}.png`, fullPage: true });
  }
  console.log(errors.length ? `CONSOLE ERRORS @${viewport.name}:\n${errors.join('\n')}` : `no console errors @${viewport.name}`);
  await context.close();
}

await browser.close();

console.log('\n=== МЕТРИКИ ===');
for (const row of all) {
  const problems = [];
  if (row.scrollWidth > row.clientWidth + 1) problems.push(`overflow ${row.scrollWidth}/${row.clientWidth}`);
  if (row.smallTargetsCount > 0) problems.push(`tap<44: ${row.smallTargetsCount}`);
  if (row.slowTransitions.length > 0) problems.push(`transitions>300ms: ${row.slowTransitions.join(',')}`);
  if (row.longAnimations.length > 0) problems.push(`animations>300ms: ${row.longAnimations.join(',')}`);
  if (row.tinyTextCount > 0) problems.push(`text<12px: ${row.tinyTextCount}`);
  if (problems.length > 0) {
    console.log(`\n${row.viewport} ${row.page}: ${problems.join(' | ')}`);
    if (row.smallTargets.length > 0) {
      console.log('  small:', JSON.stringify(row.smallTargets.slice(0, 8)));
    }
    if (row.tinyText.length > 0) console.log('  tiny:', JSON.stringify(row.tinyText));
  }
}
console.log('\nJSON:', JSON.stringify(all, null, 2));
