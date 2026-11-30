import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
const widths = [360, 390, 414, 768, 1024, 1280, 1440, 1920];
const paths = ['/', '/numbers', '/tariffs', '/how', '/faq', '/checkout', '/admin', '/nope'];
let failed = false;

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of paths) {
    await page.goto(`http://localhost:5173${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      bodyScrollWidth: document.body.scrollWidth,
    }));
    const overflow = metrics.scrollWidth > metrics.innerWidth || metrics.bodyScrollWidth > metrics.innerWidth;
    if (overflow || errors.length > 0) failed = true;
    console.log(
      `${overflow ? 'FAIL' : 'ok  '} width=${width} path=${path} sw=${metrics.scrollWidth}/${metrics.innerWidth}` +
        (errors.length ? ` errors=${errors.join(' | ')}` : ''),
    );
    errors.length = 0;
  }
  await context.close();
}

await browser.close();
console.log(failed ? 'OVERFLOW FOUND' : 'All widths clean');
process.exitCode = failed ? 1 : 0;
