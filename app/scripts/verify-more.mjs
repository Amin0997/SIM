// Проверка «Показать ещё»: до/после, тост, подсветка, автоскролл, видимость новых карточек.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'screenshots', 'final');
fs.mkdirSync(OUT, { recursive: true });

const targets = [
  { name: 'preview', url: 'http://localhost:4173/numbers', vp: { width: 1440, height: 900 } },
  { name: 'preview-mobile', url: 'http://localhost:4173/numbers', vp: { width: 390, height: 844 }, mobile: true },
  { name: 'dev', url: 'http://localhost:5173/numbers', vp: { width: 1440, height: 900 } },
];

const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;

for (const t of targets) {
  const ctx = await browser.newContext({ viewport: t.vp, isMobile: !!t.mobile, hasTouch: !!t.mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(t.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  const count = () =>
    page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[role=article]'));
      const visible = cards.filter((c) => {
        const r = c.getBoundingClientRect();
        const s = getComputedStyle(c);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.01;
      });
      return { total: cards.length, visible: visible.length };
    });

  const before = await count();
  const beforeScroll = await page.evaluate(() => Math.round(window.scrollY));
  const btn = page.locator('[data-testid="show-more-numbers"]');
  let clicked = false;
  if (await btn.count()) {
    await btn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await btn.click();
    clicked = true;
  }
  await page.waitForTimeout(1100);
  const after = await count();
  const afterScroll = await page.evaluate(() => Math.round(window.scrollY));
  const toastText = await page
    .locator('[data-sonner-toast], li[data-sonner-toast]')
    .first()
    .innerText()
    .catch(() => '');
  const addedHighlighted = await page.locator('.card-added').count();
  const btnLeft = await btn.count();

  await page.screenshot({ path: path.join(OUT, `more-${t.name}.png`) });

  const ok =
    clicked &&
    before.total === 12 &&
    after.total === 24 &&
    after.visible === 24 &&
    addedHighlighted > 0 &&
    afterScroll > beforeScroll &&
    btnLeft === 0;
  if (!ok) failed++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${t.name}`,
    JSON.stringify({
      clicked,
      before,
      after,
      toastText: toastText.replace(/\n/g, ' | ').slice(0, 80),
      addedHighlighted,
      scroll: `${beforeScroll} -> ${afterScroll}`,
      btnLeft,
      errors: errors.slice(0, 2),
    }),
  );
  await ctx.close();
}

await browser.close();
console.log(failed ? `\nПРОБЛЕМ: ${failed}` : '\nВсе проверки пройдены');
process.exit(failed ? 1 : 0);
