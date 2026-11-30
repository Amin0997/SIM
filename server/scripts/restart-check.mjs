// Проверка, что данные переживают перезапуск ПРОЦЕССА: создаёт номер/тариф/заказ,
// печатает их id и ждёт команды на повторную проверку.
// Запуск: node scripts/restart-check.mjs create|verify <idsFile>
import { writeFile, readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1:4001';
const mode = process.argv[2] ?? 'create';
const idsFile = process.argv[3] ?? 'restart-ids.json';

async function call(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const login = await call('POST', '/api/auth/login', { password: 'admin' });
if (login.status !== 200) throw new Error(`login ${login.status}`);
const token = login.body.token;

if (mode === 'create') {
  const num = await call('POST', '/api/numbers', {
    number: '+7 987 654-32-10', basePrice: 3300, discountPercent: 15, category: 'красивые', tags: ['restart', 'проверка'],
  }, token);
  const tariff = await call('POST', '/api/tariffs', {
    name: 'МегаФон Перезапуск', price: 401, description: 'Проверка персистентности', packages: [{ title: 'Основа', internetGb: 5, minutes: 100 }],
  }, token);
  const order = await call('POST', '/api/orders', {
    customer: { name: 'Пётр Пережимов', phone: '+7 999 123-45-67', email: 'persist@example.com', delivery: 'салон', city: 'Казань' },
    items: [{ kind: 'number', id: num.body.id, qty: 1 }, { kind: 'tariff', id: tariff.body.id, qty: 3 }],
  });
  const ids = { numberId: num.body.id, tariffId: tariff.body.id, orderId: order.body?.id, total: order.body?.total };
  await writeFile(idsFile, JSON.stringify(ids, null, 2));
  console.log('created:', JSON.stringify(ids));
  console.log(`  number -> ${num.status}, tariff -> ${tariff.status}, order -> ${order.status} (total=${ids.total}, ожидается ${3300 * 0.85} + 401*3 = ${Math.round(3300 * 0.85) + 401 * 3})`);
} else {
  const ids = JSON.parse(await readFile(idsFile, 'utf8'));
  const num = await call('GET', `/api/numbers/${ids.numberId}`);
  const tariff = await call('GET', `/api/tariffs/${ids.tariffId}`);
  const orders = await call('GET', '/api/orders', undefined, token);
  const order = orders.body.items.find((o) => o.id === ids.orderId);
  console.log(`number ${ids.numberId} -> ${num.status} (${num.body?.number}, finalPrice=${num.body?.finalPrice})`);
  console.log(`tariff ${ids.tariffId} -> ${tariff.status} (${tariff.body?.name}, price=${tariff.body?.price})`);
  console.log(`order  ${ids.orderId} -> ${order ? 'найден' : 'НЕ НАЙДЕН'} (total=${order?.total})`);
  const ok = num.status === 200 && tariff.status === 200 && Boolean(order) && order.total === ids.total;
  console.log(ok ? 'RESTART-PERSISTENCE OK' : 'RESTART-PERSISTENCE FAILED');
  process.exit(ok ? 0 : 1);
}
