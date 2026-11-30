// Проверка соответствия ответов API контракту (запускать при живом сервере).
const base = process.argv[2] ?? 'http://127.0.0.1:4001';
const get = async (p, t) => {
  const r = await fetch(base + p, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  return { s: r.status, b: await r.json() };
};
const keys = (o) => Object.keys(o).join(', ');

const nums = await get('/api/numbers?active=true');
const tars = await get('/api/tariffs?active=true');
console.log('number keys    :', keys(nums.b.items[0]));
console.log('tariff keys    :', keys(tars.b.items[0]));
console.log('package keys   :', keys(tars.b.items[0].packages[0]));
const numsJson = JSON.stringify(nums.b);
const tarsJson = JSON.stringify(tars.b);
console.log('numbers contain "format":', numsJson.includes('"format"'), '| tariffs contain "formats":', tarsJson.includes('"formats"'));
console.log('numbers contain "popularity":', numsJson.includes('"popularity"'));
console.log('active numbers :', nums.b.total, '| active tariffs:', tars.b.total);
console.log('popular (хиты) :', tars.b.items.filter((t) => t.popular).map((t) => t.id).join(', '));
console.log('categories     :', [...new Set(nums.b.items.map((n) => n.category))].join(', '));

const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ password: 'admin' }),
}).then((r) => r.json());
const orders = await get('/api/orders', login.token);
console.log('orders response:', keys(orders.b), '| count =', orders.b.items.length);
console.log('health counts  :', JSON.stringify((await get('/api/health')).b.counts));
