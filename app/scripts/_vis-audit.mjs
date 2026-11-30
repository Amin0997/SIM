import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * Аудит визуального слоя (ретро-стиль): скриншоты страниц витрины 1440/1024/768/390
 * + метрики (горизонтальный скролл, tap-таргеты < 44px, transition/animation > 300ms).
 * Запуск: node scripts/_vis-audit.mjs [outDir] (нужен dev-сервер и backend).
 */
const BASE = process.env.AUDIT_BASE ?? 'http://localhost:5180';
const OUT = process.argv[2] ?? 'screenshots/audit-retro';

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

async function warmUpAnimations(page) {
  // React ещё подгружает lazy-чанк — ждём, пока появится реальный контент.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.round(window.innerHeight * 0.6);
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 110));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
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
    locale: 'ru-RU',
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
    await page.waitForTimeout(item.name === 'checkout-empty' || item.name === 'notfound' ? 900 : 400);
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
      const selectors =
        'a[href], button, input, select, textarea, [role="button"], [role="switch"], [role="checkbox"], [role="slider"], [role="radio"]';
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
            cls: String(element.className).slice(0, 90),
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
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        smallTargets: smallTargets.slice(0, 24),
        smallTargetsCount: smallTargets.length,
        slowTransitions: [...new Set(slowTransitions)],
        longAnimations: [...new Set(longAnimations)],
      };
    });
    all.push({ viewport: viewport.name, page: item.name, ...metrics });
  }
  console.log(errors.length ? `CONSOLE ERRORS @${viewport.name}:\n${errors.join('\n')}` : `no console errors @${viewport.name}`);
  await context.close();
}

await browser.close();

writeFileSync(`${OUT}/metrics.json`, JSON.stringify(all, null, 2));

console.log('\n=== МЕТРИКИ ===');
for (const row of all) {
  const problems = [];
  if (row.scrollWidth > row.clientWidth + 1) problems.push(`overflow ${row.scrollWidth}/${row.clientWidth}`);
  if (row.smallTargetsCount > 0) problems.push(`tap<44: ${row.smallTargetsCount}`);
  if (row.slowTransitions.length > 0) problems.push(`transitions>300ms: ${row.slowTransitions.join(',')}`);
  if (row.longAnimations.length > 0) problems.push(`animations>300ms: ${row.longAnimations.join(',')}`);
  if (problems.length > 0) {
    console.log(`\n${row.viewport} ${row.page}: ${problems.join(' | ')}`);
    if (row.smallTargets.length > 0) console.log('  small:', JSON.stringify(row.smallTargets.slice(0, 10)));
  }
}
console.log('\nOK');
