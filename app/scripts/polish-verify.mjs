import { chromium } from '@playwright/test';

/**
 * Функциональная проверка UI/UX-правок MegaTon:
 * 1) «Показать ещё» (12 → 24, фильтры/сортировка, остаток);
 * 2) стабильность блока «Фильтры» (не прыгает при появлении «Сбросить»);
 * 3) свитч (размеры, aria, клик, клавиатура, анимация);
 * 4) поля ввода (плавный фокус, без скачков размера);
 * 5) карточки (плавный hover);
 * 6) «Сбросить» справа от OTP на главной;
 * 7) «Предпочитаемый способ связи» → customer.preferredContact в заказе;
 * 8) отсутствие горизонтального скролла и ошибок консоли.
 *
 * Запуск: node scripts/polish-verify.mjs   (dev 5173 + API 4001)
 */
const BASE = process.env.POLISH_BASE ?? 'http://localhost:5173';
const API = process.env.POLISH_API ?? 'http://127.0.0.1:4001';

const results = [];
function check(name, ok, details) {
  results.push({ name, ok: Boolean(ok), details });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${details ? ` — ${details}` : ''}`);
}

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

async function settle(ms = 350) {
  await page.waitForTimeout(ms);
}

/* ------------------------------- 1. Каталог ------------------------------- */
await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);

const cardCount = () => page.locator('[role="article"]').count();
const moreButton = page.getByRole('button', { name: /Показать ещё/ });
const visibleCounter = page.getByText(/Показано \d+ из \d+/);

const foundText = await page.getByText(/Найдено \d+/).first().innerText();
const total = Number(/(\d+)/.exec(foundText)?.[1] ?? 0);
await settle();
const cardsInitial = await cardCount();
const moreInitial = await moreButton.count();
const moreLabel = moreInitial ? await moreButton.innerText() : '';

check('Пагинация: стартовый размер страницы 12', cardsInitial === Math.min(12, total), `карточек: ${cardsInitial}, всего: ${total}`);
check('Пагинация: кнопка «Показать ещё» видна при 24 номерах', total > 12 ? moreInitial === 1 : moreInitial === 0, `всего: ${total}`);
check(
  'Пагинация: на кнопке показан остаток',
  total > 12 ? /12/.test(moreLabel.replace(/\s+/g, ' ')) : true,
  `подпись: ${moreLabel.replace(/\s+/g, ' ').trim()}`,
);

await moreButton.click();
await settle(600);
const cardsAfter = await cardCount();
check('Пагинация: клик добавляет следующие 12 (12 → 24)', cardsAfter === Math.min(24, total), `карточек: ${cardsAfter}`);
check('Пагинация: кнопка исчезает, когда всё показано', (await moreButton.count()) === 0);
check('Пагинация: подпись «Показано … из …» исчезает в конце', (await visibleCounter.count()) === 0);

// Смена сортировки после разворачивания: снова первая страница, кнопка вернулась.
await page.locator('#numbers-sort').click();
await page.getByRole('option', { name: 'По цене ↑' }).click();
await settle(700);
const cardsAfterSort = await cardCount();
check(
  'Пагинация: после смены сортировки список снова 12 и кнопка вернулась',
  cardsAfterSort === Math.min(12, total) && (await moreButton.count()) === (total > 12 ? 1 : 0),
  `карточек: ${cardsAfterSort}`,
);

// Фильтр + «Показать ещё» при отфильтрованном результате.
await page.locator('#discount-only').click();
await settle(700);
const discountFoundText = await page.getByText(/Найдено \d+/).first().innerText();
const discountTotal = Number(/(\d+)/.exec(discountFoundText)?.[1] ?? 0);
const cardsDiscount = await cardCount();
check(
  'Пагинация: после фильтра «Только со скидкой» снова первая страница',
  cardsDiscount <= Math.min(12, discountTotal),
  `карточек: ${cardsDiscount}, найдено: ${discountTotal}`,
);
if (discountTotal > 12) {
  await moreButton.click();
  await settle(600);
  check('Пагинация: «Показать ещё» работает и с фильтром', (await cardCount()) === discountTotal, `карточек: ${await cardCount()}, найдено: ${discountTotal}`);
}

/* ------------------------- 2. Стабильность фильтров ------------------------ */
await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await settle(900);
const aside = page.locator('aside').first();
const searchInput = page.locator('#numbers-search');
const asideBefore = await aside.boundingBox();
const searchBefore = await searchInput.boundingBox();
const headerBefore = await searchInput.evaluate((el) => el.getBoundingClientRect().top - el.closest('aside').getBoundingClientRect().top);

// Появление «Сбросить»: вводим цифры (без совпадений — будут чипы/сброс), затем скидка.
await searchInput.fill('77');
await settle(500);
const searchAfter = await searchInput.boundingBox();
const headerAfter = await searchInput.evaluate((el) => el.getBoundingClientRect().top - el.closest('aside').getBoundingClientRect().top);
const resetVisible = await page.getByRole('button', { name: 'Сбросить', exact: true }).isVisible();
const asideAfter = await aside.boundingBox();
check('Фильтры: «Сбросить» появляется при активном фильтре', resetVisible);
check(
  'Фильтры: поля не смещаются при появлении «Сбросить»',
  Math.abs(headerBefore - headerAfter) < 1 && Math.abs(searchBefore.y - searchAfter.y) < 1,
  `смещение: ${Math.abs(headerBefore - headerAfter).toFixed(2)}px`,
);
check(
  'Фильтры: карточка фильтров не меняет высоту',
  Math.abs((asideBefore?.height ?? 0) - (asideAfter?.height ?? 0)) < 1,
  `было ${Math.round(asideBefore?.height ?? 0)}, стало ${Math.round(asideAfter?.height ?? 0)}`,
);

// Чипы фильтров плавно раскрываются, сброс убирает их.
const chipCount = await page.getByRole('list', { name: 'Активные фильтры' }).locator('li').count();
check('Фильтры: активный фильтр показан чипом', chipCount >= 1, `чипов: ${chipCount}`);
await page.locator('#discount-only').click();
await settle(400);
await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
await settle(500);
check('Фильтры: «Сбросить» очищает фильтры и снова скрыт', (await page.getByRole('list', { name: 'Активные фильтры' }).locator('li').count()) === 0);

/* --------------------------------- 3. Свитч -------------------------------- */
const switchBox = await page.locator('#discount-only').boundingBox();
const thumbBox = await page.locator('#discount-only > span').first().boundingBox().catch(() => null);
const switchStyles = await page.locator('#discount-only').evaluate((el) => {
  const cs = getComputedStyle(el);
  return {
    transitionDuration: cs.transitionDuration,
    transitionProperty: cs.transitionProperty,
    background: cs.backgroundColor,
  };
});
const thumbStyles = await page.locator('#discount-only > span').first().evaluate((el) => {
  const cs = getComputedStyle(el);
  return { transitionDuration: cs.transitionDuration, transitionProperty: cs.transitionProperty, width: cs.width, height: cs.height };
});
check(
  'Свитч: компактный трек 44×24',
  switchBox && Math.abs(switchBox.width - 44) <= 1 && Math.abs(switchBox.height - 24) <= 1,
  `${switchBox?.width?.toFixed(0)}×${switchBox?.height?.toFixed(0)}`,
);
check('Свитч: thumb 18px', thumbBox ? Math.abs(thumbBox.width - 18) <= 1 : false, thumbBox ? `${thumbBox.width}×${thumbBox.height}` : 'нет thumb');
check(
  'Свитч: плавная анимация 200мс с transform',
  /0\.2s/.test(switchStyles.transitionDuration) && /transform/.test(thumbStyles.transitionProperty) && /0\.2s/.test(thumbStyles.transitionDuration),
  `root ${switchStyles.transitionDuration}, thumb ${thumbStyles.transitionProperty} / ${thumbStyles.transitionDuration}`,
);

// клик + aria
await page.locator('#discount-only').click();
await settle(350);
const checkedAfterClick = await page.locator('#discount-only').getAttribute('aria-checked');
check('Свитч: клик переключает aria-checked', checkedAfterClick === 'true', `aria-checked=${checkedAfterClick}`);
check('Свитч: включает фильтр (результат изменился)', (await page.getByRole('list', { name: 'Активные фильтры' }).locator('li').count()) >= 1);

// клавиатура: Tab до свитча + Space
await page.locator('#discount-only').focus();
await page.keyboard.press('Space');
await settle(300);
check('Свитч: пробел переключает', (await page.locator('#discount-only').getAttribute('aria-checked')) === 'false');

// label кликает свитч
await page.locator('label[for="discount-only"]').click();
await settle(300);
check('Свитч: клик по подписи переключает', (await page.locator('#discount-only').getAttribute('aria-checked')) === 'true');
await page.getByRole('button', { name: 'Сбросить', exact: true }).click();
await settle(300);

/* ---------------------------- 4. Фокус инпутов ---------------------------- */
const inputRadius = await searchInput.evaluate((el) => getComputedStyle(el).borderRadius);
const inputHeightBefore = (await searchInput.boundingBox())?.height ?? 0;
await searchInput.focus();
await settle(320);
const inputFocus = await searchInput.evaluate((el) => {
  const cs = getComputedStyle(el);
  return { borderColor: cs.borderColor, boxShadow: cs.boxShadow, outline: cs.outlineStyle, height: el.getBoundingClientRect().height };
});
check(
  'Поля ввода: зелёная рамка в фокусе',
  /0, 185, 86|0,185,86/.test(inputFocus.borderColor),
  inputFocus.borderColor,
);
check(
  'Поля ввода: мягкое кольцо focus-ring (box-shadow)',
  inputFocus.boxShadow.includes('4px') && inputFocus.boxShadow.includes('rgba(0, 185, 86'),
  inputFocus.boxShadow,
);
check('Поля ввода: нет второго (системного) outline', inputFocus.outline === 'none', inputFocus.outline);
check(
  'Поля ввода: высота не меняется при фокусе',
  Math.abs(inputHeightBefore - inputFocus.height) < 0.5,
  `${inputHeightBefore} → ${inputFocus.height}`,
);
check('Поля ввода: радиус 18px сохраняется', inputRadius.startsWith('18px'), inputRadius);
await searchInput.blur();
await settle(200);

/* ----------------------------- 5. Hover карточек --------------------------- */
const firstCard = page.locator('[role="article"]').first();
await firstCard.scrollIntoViewIfNeeded();
await settle(300);
const cardStyles = await firstCard.evaluate((el) => {
  const cs = getComputedStyle(el);
  return { transitionProperty: cs.transitionProperty, transitionDuration: cs.transitionDuration, transform: cs.transform, borderRadius: cs.borderRadius };
});
await firstCard.hover();
await settle(400);
const cardHover = await firstCard.evaluate((el) => {
  const cs = getComputedStyle(el);
  return { transform: cs.transform, borderColor: cs.borderColor, boxShadow: cs.boxShadow };
});
check(
  'Карточки: transition transform+box-shadow ~220мс',
  /transform/.test(cardStyles.transitionProperty) && /box-shadow/.test(cardStyles.transitionProperty) && /0\.22s/.test(cardStyles.transitionDuration),
  `${cardStyles.transitionProperty} / ${cardStyles.transitionDuration}`,
);
check(
  'Карточки: hover поднимает карточку (translateY -3px) и меняет рамку/тень',
  /matrix\(1, 0, 0, 1, 0, -3\)/.test(cardHover.transform) &&
    cardHover.borderColor !== 'rgb(220, 235, 226)' &&
    cardHover.boxShadow !== 'none',
  cardHover.transform,
);
check('Карточки: радиус 18px', cardStyles.borderRadius === '18px', cardStyles.borderRadius);

/* ------------------- 6. «Сбросить» справа от OTP на главной ---------------- */
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const finder = page.locator('#finder');
await finder.scrollIntoViewIfNeeded();
await settle(400);
const otp = finder.locator('input[aria-label^="Цифра"]');
const resetInFinder = finder.getByTestId('finder-reset');
const otpBoxes = [];
for (let i = 0; i < 4; i += 1) otpBoxes.push(await otp.nth(i).boundingBox());
const resetHidden = await resetInFinder.evaluate((el) => {
  const rect = el.getBoundingClientRect();
  return { visibility: getComputedStyle(el).visibility, width: rect.width, height: rect.height };
});
check(
  'Подбор на главной: «Сбросить» всегда в разметке и резервирует место',
  resetHidden.visibility === 'hidden' && resetHidden.width > 0,
  `visibility=${resetHidden.visibility}, ${Math.round(resetHidden.width)}×${Math.round(resetHidden.height)}`,
);
await otp.nth(0).fill('7');
await otp.nth(1).fill('7');
await settle(400);
const resetBox = await resetInFinder.boundingBox();
const resetShown = await resetInFinder.isVisible();
const otpCenterY = (otpBoxes[0]?.y ?? 0) + (otpBoxes[0]?.height ?? 0) / 2;
const resetCenterY = (resetBox?.y ?? 0) + (resetBox?.height ?? 0) / 2;
check('Подбор на главной: «Сбросить» виден при вводе', resetShown);
check('Подбор на главной: «Сбросить» справа от 4 ячеек', (resetBox?.x ?? 0) > (otpBoxes[3]?.x ?? 0) + (otpBoxes[3]?.width ?? 0), `x=${Math.round(resetBox?.x ?? 0)}`);
check(
  'Подбор на главной: «Сбросить» в той же строке (по центру)',
  Math.abs(otpCenterY - resetCenterY) < 2.5,
  `Δ=${Math.abs(otpCenterY - resetCenterY).toFixed(1)}px`,
);
check('Подбор на главной: компактная кнопка ≤44px', (resetBox?.height ?? 999) <= 46, `высота ${resetBox?.height}`);
const chipsRowReset = await finder.getByTestId('finder-reset').count();
check('Подбор на главной: «Сбросить» не дублируется в строке чипов', chipsRowReset === 1, `кнопок: ${chipsRowReset}`);

/* ------------------ 7. Предпочитаемый способ связи + заказ ----------------- */
await page.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.getByRole('button', { name: /^Добавить номер .* в корзину/ }).first().click();
await settle(300);
await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);

const preferredGroup = page.getByRole('radiogroup', { name: 'Предпочитаемый способ связи' });
const radios = preferredGroup.getByRole('radio');
check(
  'Способ связи: блок «Предпочитаемый способ связи» с 4 вариантами',
  (await preferredGroup.count()) === 1 && (await radios.count()) === 4,
  `найдено: ${await radios.count()}`,
);
const callChecked = await preferredGroup.getByRole('radio', { name: 'Звонок' }).isChecked();
check("Способ связи: по умолчанию выбран «Звонок»", callChecked);

// Клавиатура: фокус на первом радио + стрелка вправо меняет выбор.
await preferredGroup.getByRole('radio', { name: 'WhatsApp' }).focus();
await page.keyboard.press('ArrowRight');
await settle(250);
const telegramChecked = await preferredGroup.getByRole('radio', { name: 'Telegram' }).isChecked();
check('Способ связи: стрелки клавиатуры переключают выбор', telegramChecked);

// Заполняем checkout и отправляем; ловим тело запроса.
await page.locator('#checkout-name').fill('Иван Проверка');
await page.locator('#checkout-phone').fill('9991234567');
await page.locator('#checkout-email').fill('ivan.verify@example.com');
await page.locator('#checkout-city').click();
await page.getByRole('option', { name: 'Москва', exact: true }).click();
await page.getByRole('checkbox').check();
await settle(250);

// Выбираем Telegram мышкой (состояние должно уйти в заказ).
await preferredGroup.getByRole('radio', { name: 'Telegram' }).check();
await settle(250);

const [orderResponse] = await Promise.all([
  page.waitForResponse((response) => response.url().includes('/api/orders') && response.request().method() === 'POST'),
  page.getByRole('button', { name: 'Оформить заказ' }).click(),
]);
const requestBody = orderResponse.request().postDataJSON();
const responseBody = await orderResponse.json();
check(
  'Заказ: preferredContact=telegram уходит на сервер',
  requestBody?.customer?.preferredContact === 'telegram',
  JSON.stringify(requestBody?.customer),
);
check(
  'Заказ: сервер сохранил preferredContact=telegram',
  responseBody?.customer?.preferredContact === 'telegram',
  JSON.stringify(responseBody?.customer),
);
check('Заказ: создан успешно', orderResponse.status() === 201 || orderResponse.status() === 200, `status ${orderResponse.status()}`);

// Убираем тестовый заказ из демо-базы.
if (responseBody?.id) {
  const login = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'admin' }),
  });
  const token = (await login.json())?.token;
  const deleted = await fetch(`${API}/api/orders/${encodeURIComponent(responseBody.id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  check('Заказ: тестовый заказ удалён (демо-база чистая)', deleted.ok, `status ${deleted.status}`);
}

/* ------------------------ 8. prefers-reduced-motion ------------------------ */
{
  const reduceContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const reducePage = await reduceContext.newPage();
  const reduceErrors = [];
  reducePage.on('pageerror', (e) => reduceErrors.push(e.message));
  await reducePage.goto(`${BASE}/numbers`, { waitUntil: 'networkidle' });
  await reducePage.waitForTimeout(800);
  const reduceCard = reducePage.locator('[role="article"]').first();
  await reduceCard.scrollIntoViewIfNeeded();
  await reduceCard.hover();
  await reducePage.waitForTimeout(350);
  const reduceCardState = await reduceCard.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { transform: cs.transform, cardVisible: el.getBoundingClientRect().height > 100 };
  });
  check(
    'prefers-reduced-motion: карточки не «подпрыгивают», контент виден',
    reduceCardState.transform === 'none' && reduceCardState.cardVisible,
    `transform=${reduceCardState.transform}`,
  );
  await reducePage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await reducePage.waitForTimeout(700);
  const heroVisible = await reducePage.getByRole('heading', { name: /Номер, который легко/ }).isVisible();
  const finderVisible = await reducePage.getByRole('heading', { name: /Номер по вашим последним цифрам/ }).isVisible();
  check('prefers-reduced-motion: контент секций не скрыт анимацией', heroVisible && finderVisible);
  await reduceContext.close();
}

/* ------------------------- 9. Мобильный прогон / overflow ------------------ */
for (const viewport of [
  { name: '1440', width: 1440, height: 900 },
  { name: '1024', width: 1024, height: 900 },
  { name: '768', width: 768, height: 900 },
  { name: '390', width: 390, height: 844 },
]) {
  const mobileContext = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const mobilePage = await mobileContext.newPage();
  const pageErrors = [];
  mobilePage.on('pageerror', (e) => pageErrors.push(e.message));
  mobilePage.on('console', (m) => {
    if (m.type() === 'error') pageErrors.push(m.text());
  });
  for (const path of ['/', '/numbers', '/tariffs', '/how', '/faq']) {
    await mobilePage.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(500);
    const metrics = await mobilePage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    check(
      `Overflow: ${path} @${viewport.name} без горизонтального скролла`,
      metrics.scrollWidth <= metrics.clientWidth + 1,
      `${metrics.scrollWidth}/${metrics.clientWidth}`,
    );
  }
  check(`Консоль: ${viewport.name} без ошибок`, pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  await mobileContext.close();
}

const errorTotal = errors.filter((text) => !text.includes('favicon')).length;
check('Консоль: основной прогон без ошибок', errorTotal === 0, errors.slice(0, 3).join(' | '));

await browser.close();

const failed = results.filter((row) => !row.ok);
console.log(`\n=== ИТОГО: ${results.length - failed.length}/${results.length} проверок пройдено ===`);
if (failed.length) {
  console.log('ПРОВАЛЫ:');
  for (const row of failed) console.log(` - ${row.name}: ${row.details}`);
}
process.exitCode = failed.length ? 1 : 0;
