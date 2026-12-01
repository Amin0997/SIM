// Проверка обновлённого прода: контакты, мессенджеры, популярные номера, MegaTonSim на тарифах.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://amin0997.github.io/SIM';
const OUT = path.join(process.cwd(), 'screenshots', 'live-pages');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (n, ok, extra = '') => {
  results.push({ n, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${extra ? ' — ' + extra : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

// Главная
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
const home = await page.locator('body').innerText();
check('Главная: блок «Популярные номера этой недели»', /Популярные номера этой недели/i.test(home));
const popularCards = await page.locator('[role=article]').count();
check('Главная: популярные карточки отрисованы', popularCards >= 4, `карточек=${popularCards}`);
check('Главная: бейдж «Популярный»', /Популярн/i.test(home));

// Телефон и почта в шапке/странице
check('Телефон +7 938 311-11-38 в шапке', /\+7\s?938\s?311-11-38/.test(home));
const mailLinks = await page.locator('a[href^="mailto:"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
check('E-mail 79283137004@yandex.ru', mailLinks.some((h) => h && h.includes('79283137004@yandex.ru')), mailLinks[0] || 'нет');
check('Старый телефон 8 800 отсутствует', !/8\s?800\s?550-05-00/.test(home));

// Футер
await page.locator('footer').scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
const footer = await page.locator('footer').innerText();
check('Футер: второй номер +7 (8652) 21-11-38', /\+7\s?\(8652\)\s?21-11-38/.test(footer));
check('Футер: блок «Мессенджеры для связи»', /Мессенджеры для связи/i.test(footer));
const messengerHrefs = await page.locator('footer a[href^="https://"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
check('Футер: ссылка Max', messengerHrefs.includes('https://max.ru/id263214474046_biz'), messengerHrefs.slice(0, 5).join(' '));
check('Футер: ссылка VK', messengerHrefs.includes('https://vk.ru/meganumbers'));
check('Футер: ссылка Telegram', messengerHrefs.includes('https://t.me/megat0nsim'));
await page.locator('footer').screenshot({ path: path.join(OUT, 'footer-1440.png') });

// Тарифы: бренд на карточке
await page.goto(BASE + '/tariffs', { waitUntil: 'networkidle' });
await page.waitForTimeout(2200);
const tariffsText = await page.locator('body').innerText();
check('Тарифы: карточка с MegaTonSim', /MegaTonSim/.test(tariffsText));
await page.screenshot({ path: path.join(OUT, 'tariffs-1440.png') });

// Мобильный футер и главная
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mob.newPage();
await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
await mp.waitForTimeout(2200);
const mHome = await mp.locator('body').innerText();
check('Мобильный: телефон в шапке', /938\s?311-11-38/.test(mHome));
const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
check('Мобильный: без горизонтального скролла', overflow <= 1, `overflow=${overflow}`);
await mp.screenshot({ path: path.join(OUT, 'home-390.png'), fullPage: false });

const realErrors = errors.filter((t) => !/401 \(Unauthorized\)/.test(t) && !/Failed to load resource: the server responded with a status of 404/.test(t));
check('Нет ошибок консоли', realErrors.length === 0, realErrors.slice(0, 2).join(' | '));

await browser.close();
fs.writeFileSync(path.join(OUT, 'verify-round4.json'), JSON.stringify(results, null, 2), 'utf8');
const failed = results.filter((r) => !r.ok);
console.log(`\nИтого: ${results.length - failed.length}/${results.length}`);
process.exit(failed.length ? 1 : 0);

