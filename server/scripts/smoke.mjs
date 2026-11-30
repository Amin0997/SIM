// Скриптовый smoke-тест живого сервера (UTF-8 безопасно, в отличие от PowerShell).
// Запуск: node scripts/smoke.mjs [baseUrl]
const base = process.argv[2] ?? 'http://127.0.0.1:4001';
let failures = 0;

async function call(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, body: json, text };
}

function check(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: ${actual}${ok ? '' : ` (ожидалось ${expected})`}`);
}

const health = await call('GET', '/api/health');
check('GET /api/health', health.status, 200);
console.log(`      counts: ${JSON.stringify(health.body.counts)} | db: ${health.body.storage.file}`);

const login = await call('POST', '/api/auth/login', { password: 'admin' });
check('POST /api/auth/login (admin)', login.status, 200);
const token = login.body.token;
console.log(`      token: ${token.slice(0, 24)}... expiresAt=${login.body.expiresAt}`);

check('POST /api/auth/login (неверный пароль)', (await call('POST', '/api/auth/login', { password: 'nope' })).status, 401);
check('GET /api/auth/me (token)', (await call('GET', '/api/auth/me', undefined, token)).status, 200);
check('POST /api/numbers без токена', (await call('POST', '/api/numbers', { number: '+7 900 111-22-33', basePrice: 1000, category: 'простые' })).status, 401);

const created = await call('POST', '/api/numbers', {
  number: '+7 900 111-22-33',
  basePrice: 5000,
  discountPercent: 20,
  category: 'красивые',
  tags: ['smoke', 'api'],
  description: 'Проверка API',
}, token);
check('POST /api/numbers', created.status, 201);
const numId = created.body.id;
console.log(`      created: id=${numId} number=${created.body.number} digits=${created.body.digits} suffix=${created.body.suffix} finalPrice=${created.body.finalPrice} has.format=${'format' in created.body}`);
check('номер без поля format', 'format' in created.body, false);
check('finalPrice = 5000*0.8', created.body.finalPrice, 4000);

const patched = await call('PATCH', `/api/numbers/${numId}`, { manualPrice: 1111, active: false }, token);
check('PATCH /api/numbers/:id', patched.status, 200);
check('manualPrice перекрывает скидку (finalPrice)', patched.body.finalPrice, 1111);
check('PATCH active=false', patched.body.active, false);

// выключенный номер нельзя купить -> 409
const orderBytes = JSON.stringify({
  customer: { name: 'Смоук Тестов', phone: '+7 901 222-33-44', email: 'smoke@example.com', delivery: 'eSIM', city: 'Москва' },
  items: [{ kind: 'number', id: numId, qty: 1 }, { kind: 'tariff', id: 'mf-optimum', qty: 2 }],
});
const inactiveRes = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: orderBytes });
const inactiveBody = await inactiveRes.json();
check('POST /api/orders (номер выключен) -> 409 CONFLICT', inactiveRes.status, 409);
console.log(`      error: ${JSON.stringify(inactiveBody)}`);

await call('PATCH', `/api/numbers/${numId}`, { active: true }, token);

const tariff = await call('POST', '/api/tariffs', {
  name: 'МегаФон Smoke',
  price: 555,
  description: 'Тестовый тариф',
  popular: true,
  packages: [{ title: 'Основной', internetGb: 25, minutes: 500, socialUnlimited: true }],
}, token);
check('POST /api/tariffs', tariff.status, 201);
check('тариф без поля formats', 'formats' in tariff.body, false);

// manualPrice снят -> цена считается как 5000 * (1 - 0.20) = 4000; тариф mf-optimum 599 x 2
await call('PATCH', `/api/numbers/${numId}`, { manualPrice: null }, token);
const orderRes = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: orderBytes });
const order = await orderRes.json();
check('POST /api/orders', orderRes.status, 201);
check('итог = 4000 + 599*2 (сервер считает сам)', order.total, 4000 + 599 * 2);
console.log(`      order ${order.id}: ${order.items.map((i) => `${i.title}=${i.lineTotal}`).join('; ')} | customer: ${order.customer.name}/${order.customer.delivery}/${order.customer.city}`);

check('GET /api/orders без токена', (await call('GET', '/api/orders')).status, 401);const list = await call('GET', '/api/orders', undefined, token);
check('GET /api/orders (token)', list.status, 200);
console.log(`      orders: ${list.body.items.length}, totalSum=${list.body.totalSum}`);

const bad = await call('POST', '/api/numbers', { number: '123', basePrice: -1, category: 'xxx' }, token);
check('POST /api/numbers (невалидные) -> 400', bad.status, 400);
console.log(`      error: ${JSON.stringify(bad.body)}`);
const fmt = await call('POST', '/api/numbers', { number: '+7 900 555-66-77', basePrice: 100, category: 'простые', format: 'eSIM' }, token);
check('POST /api/numbers с полем format -> 400', fmt.status, 400);

check('DELETE /api/orders/:id', (await call('DELETE', `/api/orders/${order.id}`, undefined, token)).status, 200);
check('DELETE /api/tariffs/:id', (await call('DELETE', `/api/tariffs/${tariff.body.id}`, undefined, token)).status, 200);
check('DELETE /api/numbers/:id', (await call('DELETE', `/api/numbers/${numId}`, undefined, token)).status, 200);

const finalHealth = await call('GET', '/api/health');
console.log(`      после очистки: ${JSON.stringify(finalHealth.body.counts)}`);

console.log(failures === 0 ? '\nSMOKE OK — все проверки прошли' : `\nSMOKE FAILED — ${failures} проверок упало`);
process.exit(failures === 0 ? 0 : 1);
