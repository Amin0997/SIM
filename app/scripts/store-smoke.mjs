import { chromium } from '@playwright/test';

/**
 * Runtime-проверка публичного API стора прямо в браузере:
 * Vite отдаёт TS-модули, поэтому импортируем слайсы и дергаем actions/selectors.
 */
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);

const result = await page.evaluate(async () => {
  const { store } = await import('/src/app/store.ts');
  const numbersSlice = await import('/src/features/numbers/numbersSlice.ts');
  const tariffsSlice = await import('/src/features/tariffs/tariffsSlice.ts');
  const cartSlice = await import('/src/features/cart/cartSlice.ts');
  const cartSelectors = await import('/src/features/cart/cartSelectors.ts');
  const ordersSlice = await import('/src/features/orders/ordersSlice.ts');
  const sessionSlice = await import('/src/features/session/sessionSlice.ts');
  const uiSlice = await import('/src/features/ui/uiSlice.ts');
  const utils = await import('/src/lib/utils.ts');

  const checks = {};
  const state = () => store.getState();
  const pass = (name, value) => {
    checks[name] = Boolean(value);
  };

  pass('seeds: 24 numbers', numbersSlice.selectNumbers(state()).length === 24);
  pass('seeds: 12 tariffs', tariffsSlice.selectTariffs(state()).length === 12);
  pass(
    'seeds: prices in range 590..24900',
    numbersSlice
      .selectNumbers(state())
      .every((number) => utils.finalNumberPrice(number) >= 590 && utils.finalNumberPrice(number) <= 24900),
  );
  pass(
    'seeds: discounts 0..90 and some within 5..30',
    numbersSlice.selectNumbers(state()).every((n) => n.discountPercent >= 0 && n.discountPercent <= 90) &&
      numbersSlice.selectNumbers(state()).some((n) => n.discountPercent >= 5 && n.discountPercent <= 30),
  );

  // cart
  store.dispatch(cartSlice.clear());
  store.dispatch(cartSlice.addNumber('megafon-7777777'));
  store.dispatch(cartSlice.addNumber('megafon-7777777'));
  pass('cart: number deduplicated', cartSlice.selectCartCount(state()) === 1);
  store.dispatch(cartSlice.addTariff({ id: 'mf-optimum', qty: 2 }));
  pass('cart: total 26 098', cartSelectors.selectCartTotal(state()) === 26098);
  store.dispatch(cartSlice.setQty({ kind: 'tariff', id: 'mf-optimum', qty: 0 }));
  pass('cart: qty clamped to 1', cartSelectors.selectCartTotal(state()) === 25499);
  store.dispatch(cartSlice.setQty({ kind: 'tariff', id: 'mf-optimum', qty: 2 }));
  store.dispatch(cartSlice.addTariff({ id: 'mf-optimum', qty: 1 }));
  pass('cart: tariff qty accumulates (3)', cartSelectors.selectCartTotal(state()) === 26697);
  store.dispatch(cartSlice.setQty({ kind: 'tariff', id: 'mf-optimum', qty: 2 }));

  // checkout → order + clear cart
  const snapshot = state().cart.items.map((item) => ({ ...item }));
  const total = cartSelectors.selectCartTotal(state());
  store.dispatch(
    ordersSlice.checkout({
      customer: {
        name: 'Иван',
        phone: '+7 999 000-00-00',
        email: 'ivan@example.com',
        delivery: 'eSIM',
        city: 'Москва',
      },
      items: snapshot,
      total,
    }),
  );
  pass('orders: checkout creates order with total', state().orders.items.length === 1 && state().orders.items[0].total === total);
  pass('orders: checkout clears cart', state().cart.items.length === 0);
  pass('orders: customer saved', state().orders.items[0].customer.email === 'ivan@example.com');

  // session
  store.dispatch(sessionSlice.login('wrong'));
  pass('session: wrong password rejected', sessionSlice.selectIsAuthenticated(state()) === false);
  store.dispatch(sessionSlice.login('admin'));
  pass('session: admin login accepted', sessionSlice.selectIsAuthenticated(state()) === true);
  store.dispatch(sessionSlice.logout());
  pass('session: logout', sessionSlice.selectIsAuthenticated(state()) === false);

  // ui
  store.dispatch(uiSlice.openCart());
  pass('ui: cart opens', uiSlice.selectIsCartOpen(state()) === true);
  store.dispatch(uiSlice.closeCart());
  pass('ui: cart closes', uiSlice.selectIsCartOpen(state()) === false);

  // numbers CRUD
  const baselineNumbers = numbersSlice.selectNumbers(state()).length;
  store.dispatch(numbersSlice.toggleNumberActive('megafon-9999999'));
  pass('numbers: toggle active', numbersSlice.selectNumberById(state(), 'megafon-9999999').active === false);
  store.dispatch(numbersSlice.toggleNumberActive('megafon-9999999'));
  store.dispatch(numbersSlice.updateNumber({ id: 'megafon-9999999', changes: { manualPrice: 10000 } }));
  pass('numbers: manual price wins', utils.finalNumberPrice(numbersSlice.selectNumberById(state(), 'megafon-9999999')) === 10000);
  store.dispatch(numbersSlice.updateNumber({ id: 'megafon-9999999', changes: { manualPrice: null } }));
  store.dispatch(
    numbersSlice.addNumber({
      id: 'test-number',
      number: '+7 900 000-00-01',
      digits: '9000000001',
      suffix: '0001',
      basePrice: 1000,
      discountPercent: 10,
      manualPrice: null,
      format: 'eSIM',
      category: 'простые',
      tags: [],
      active: true,
      createdAt: new Date().toISOString(),
    }),
  );
  pass('numbers: add', numbersSlice.selectNumbers(state()).length === baselineNumbers + 1);
  store.dispatch(numbersSlice.removeNumber('test-number'));
  pass('numbers: remove', numbersSlice.selectNumbers(state()).length === baselineNumbers);

  // tariffs CRUD
  store.dispatch(tariffsSlice.updateTariff({ id: 'mf-optimum', changes: { price: 700 } }));
  pass('tariffs: update price', tariffsSlice.selectTariffById(state(), 'mf-optimum').price === 700);
  store.dispatch(tariffsSlice.updateTariff({ id: 'mf-optimum', changes: { price: 599 } }));
  store.dispatch(tariffsSlice.toggleTariffActive('mf-optimum'));
  pass('tariffs: toggle active', tariffsSlice.selectTariffById(state(), 'mf-optimum').active === false);
  store.dispatch(tariffsSlice.toggleTariffActive('mf-optimum'));

  // persistence
  const raw = localStorage.getItem('megaton:v1');
  const envelope = raw ? JSON.parse(raw) : null;
  pass('persistence: envelope versioned', envelope?.version === 1);
  pass('persistence: orders persisted', envelope?.state.orders.items.length === state().orders.items.length);
  pass('persistence: numbers persisted', envelope?.state.numbers.items.length === 24);

  // cleanup demo mutations
  store.dispatch(ordersSlice.clearOrders());
  store.dispatch(cartSlice.clear());
  return checks;
});

let failed = 0;
for (const [name, ok] of Object.entries(result)) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
}
console.log(`\nSUMMARY: ${Object.keys(result).length - failed}/${Object.keys(result).length} passed`);
if (errors.length) console.log('CONSOLE ERRORS:\n' + errors.join('\n'));
if (failed > 0 || errors.length > 0) process.exitCode = 1;

await browser.close();
