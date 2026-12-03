import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import {
  createTestContext,
  findForbiddenKeys,
  sampleNumber,
  sampleTariff,
  type TestContext,
} from './helpers.js';

/**
 * API-тесты MegaTon (node:test + supertest). Каждый describe работает со своей
 * временной папкой данных; тесты внутри describe идут последовательно и
 * используют общий инстанс приложения.
 */

let ctx: TestContext;
let token = '';

before(async () => {
  ctx = await createTestContext();
});

after(async () => {
  await ctx.close();
});

describe('health', () => {
  it('GET /api/health отдаёт 200 и статус ok', async () => {
    const res = await request(ctx.app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.storage.driver, 'json-file');
  });

  it('health отдаёт счётчики из сидов: 24 номера и 12 тарифов', async () => {
    const res = await request(ctx.app).get('/api/health');
    assert.equal(res.body.counts.numbers, 24);
    assert.equal(res.body.counts.tariffs, 12);
    assert.equal(res.body.counts.orders, 0);
    assert.equal(res.body.counts.ordersNew, 0);
    assert.equal(res.body.counts.ordersCompleted, 0);
  });

  it('неизвестный маршрут -> 404 с JSON-ошибкой', async () => {
    const res = await request(ctx.app).get('/api/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
    assert.equal(typeof res.body.error.message, 'string');
  });

  it('CORS: dev-origin получает Access-Control-Allow-Origin, preflight -> 204', async () => {
    const res = await request(ctx.app)
      .options('/api/numbers')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.match(String(res.headers['access-control-allow-methods']), /PATCH/);
  });
});

describe('авторизация', () => {
  it('POST /api/auth/login без пароля -> 400 VALIDATION_ERROR', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({});
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('POST /api/auth/login с неверным паролем -> 401 INVALID_CREDENTIALS', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ password: 'wrong-password' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('POST /api/auth/login с паролем admin -> 200 и токен', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ password: 'admin' });
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, 'string');
    assert.ok((res.body.token as string).length > 40);
    assert.ok(new Date(res.body.expiresAt).getTime() > Date.now());
    assert.deepEqual(res.body.admin, { login: 'admin' });
    token = res.body.token as string;
  });

  it('GET /api/auth/me с токеном -> 200, без токена -> 401', async () => {
    const ok = await request(ctx.app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body.admin, { login: 'admin' });

    const denied = await request(ctx.app).get('/api/auth/me');
    assert.equal(denied.status, 401);
    assert.equal(denied.body.error.code, 'UNAUTHORIZED');
  });

  it('битый Bearer-токен -> 401 INVALID_TOKEN', async () => {
    const res = await request(ctx.app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_TOKEN');
  });

  it('POST /api/auth/change-password: короткий пароль -> 400', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ newPassword: 'abc' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('смена пароля отзывает старый токен; новый пароль работает, старый — нет', async () => {
    const changed = await request(ctx.app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'admin', newPassword: 'supersecret' });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.ok, true);
    const freshToken = changed.body.token as string;
    assert.notEqual(freshToken, token);

    const revoked = await request(ctx.app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(revoked.status, 401);
    assert.equal(revoked.body.error.code, 'INVALID_TOKEN');

    const oldPassword = await request(ctx.app).post('/api/auth/login').send({ password: 'admin' });
    assert.equal(oldPassword.status, 401);

    const newPassword = await request(ctx.app).post('/api/auth/login').send({ password: 'supersecret' });
    assert.equal(newPassword.status, 200);
    token = newPassword.body.token as string;
  });

  it('POST /api/auth/logout -> 200 { ok: true }', async () => {
    const res = await request(ctx.app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });
});

describe('номера: публичные GET', () => {
  it('GET /api/numbers отдаёт 24 номера', async () => {
    const res = await request(ctx.app).get('/api/numbers');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 24);
    assert.equal(res.body.items.length, 24);
  });

  it('в номерах нет format/popularity, есть boolean popular; finalPrice считает скидку', async () => {
    const res = await request(ctx.app).get('/api/numbers');
    assert.equal(res.status, 200);
    for (const item of res.body.items) {
      assert.ok(!('format' in item), `у ${item.id} лишнее поле format`);
      assert.ok(!('formats' in item), `у ${item.id} лишнее поле formats`);
      assert.ok(!('popularity' in item), `у ${item.id} лишнее поле popularity`);
      assert.equal(typeof item.popular, 'boolean', `у ${item.id} popular должен быть boolean`);
      const expected = item.manualPrice ?? Math.round(item.basePrice * (1 - item.discountPercent / 100));
      assert.equal(item.finalPrice, expected);
    }
    // В сидах 4 «популярных номера недели».
    const popular = (res.body.items as Array<{ id: string; popular: boolean }>).filter((n) => n.popular);
    assert.equal(popular.length, 4, `популярных номеров в сидах: ${popular.map((n) => n.id).join(', ')}`);
  });

  it('фильтр category=зеркальные возвращает только зеркальные', async () => {
    const res = await request(ctx.app).get('/api/numbers').query({ category: 'зеркальные' });
    assert.equal(res.status, 200);
    assert.ok(res.body.items.length > 0);
    for (const item of res.body.items) assert.equal(item.category, 'зеркальные');
  });

  it('поиск q=777 находит номера по цифрам', async () => {
    const res = await request(ctx.app).get('/api/numbers').query({ q: '777' });
    assert.equal(res.status, 200);
    assert.ok(res.body.items.length >= 1);
    for (const item of res.body.items) assert.ok(item.digits.includes('777'), item.number);
  });

  it('сортировка price-asc идёт по возрастанию итоговой цены', async () => {
    const res = await request(ctx.app).get('/api/numbers').query({ sort: 'price-asc' });
    const prices = (res.body.items as Array<{ finalPrice: number }>).map((n) => n.finalPrice);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('фильтр active=false возвращает пустой список (все сиды активны)', async () => {
    const res = await request(ctx.app).get('/api/numbers').query({ active: 'false' });
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 0);
  });

  it('GET /api/numbers/:id для несуществующего -> 404', async () => {
    const res = await request(ctx.app).get('/api/numbers/megafon-does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });
});

describe('номера: CRUD админки', () => {
  let createdId = '';

  it('POST /api/numbers без токена -> 401', async () => {
    const res = await request(ctx.app).post('/api/numbers').send(sampleNumber);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('POST /api/numbers с невалидными полями -> 400 с details', async () => {
    const res = await ctx
      .authAgent(token)
      .post('/api/numbers')
      .send({ number: '12', basePrice: -5, discountPercent: 95, category: 'нет-такой' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const paths = (res.body.error.details as Array<{ path: string }>).map((d) => d.path);
    assert.ok(paths.includes('number'));
    assert.ok(paths.includes('basePrice'));
    assert.ok(paths.includes('discountPercent'));
    // Категория проверяется по справочнику отдельным запросом (см. блок «категории»).
  });

  it('POST /api/numbers с полем format отклоняется (400) — формат в модели удалён', async () => {
    const res = await ctx
      .authAgent(token)
      .post('/api/numbers')
      .send({ ...sampleNumber, number: '+7 966 000-00-01', format: 'eSIM' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('POST /api/numbers создаёт номер -> 201, digits/suffix вычислены сервером', async () => {
    const res = await ctx.authAgent(token).post('/api/numbers').send(sampleNumber);
    assert.equal(res.status, 201);
    assert.equal(res.body.number, '+7 966 123-45-67');
    assert.equal(res.body.digits, '9661234567');
    assert.equal(res.body.suffix, '4567');
    assert.equal(res.body.finalPrice, 6000); // 7500 * 0.8
    assert.equal(res.body.popular, false, 'без popular при создании по умолчанию false');
    assert.ok(!('format' in res.body));
    createdId = res.body.id as string;
    assert.ok(createdId.startsWith('megafon-'));
  });

  it('popular номера: создаётся true, патчится и не сбрасывается чужим патчем', async () => {
    // Создание с popular: true.
    const created = await ctx
      .authAgent(token)
      .post('/api/numbers')
      .send({ number: '+7 964 000-00-07', basePrice: 5000, category: 'красивые', popular: true });
    assert.equal(created.status, 201);
    assert.equal(created.body.popular, true);
    const id = created.body.id as string;

    // Публичное чтение отдаёт флаг.
    const fromPublic = await request(ctx.app).get(`/api/numbers/${id}`);
    assert.equal(fromPublic.status, 200);
    assert.equal(fromPublic.body.popular, true);

    // Патч другого поля не сбрасывает popular.
    const other = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ tags: ['неделя'] });
    assert.equal(other.status, 200);
    assert.equal(other.body.popular, true, 'popular не должен сбрасываться в false');

    // Явное переключение флага работает.
    const off = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ popular: false });
    assert.equal(off.status, 200);
    assert.equal(off.body.popular, false);

    // popular — самостоятельное поле патча (не «пустое тело»).
    const on = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ popular: true });
    assert.equal(on.status, 200);
    assert.equal(on.body.popular, true);

    // Список (в т.ч. с фильтром active) содержит флаг.
    const list = await request(ctx.app).get('/api/numbers').query({ active: 'true' });
    const fromList = (list.body.items as Array<{ id: string; popular: boolean }>).find((n) => n.id === id);
    assert.ok(fromList, 'созданный номер должен быть в списке');
    assert.equal(fromList.popular, true);

    await ctx.authAgent(token).delete(`/api/numbers/${id}`);
  });

  it('POST /api/numbers с дублирующимися цифрами -> 409', async () => {
    const res = await ctx
      .authAgent(token)
      .post('/api/numbers')
      .send({ ...sampleNumber, number: '+7 (966) 123-45-67' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'CONFLICT');
  });

  it('PATCH /api/numbers/:id частично обновляет и пересчитывает итог', async () => {
    const res = await ctx
      .authAgent(token)
      .patch(`/api/numbers/${createdId}`)
      .send({ manualPrice: 1000 });
    assert.equal(res.status, 200);
    assert.equal(res.body.manualPrice, 1000);
    assert.equal(res.body.finalPrice, 1000);
    assert.equal(res.body.basePrice, 7500); // не тронуто

    const second = await ctx.authAgent(token).patch(`/api/numbers/${createdId}`).send({ active: false });
    assert.equal(second.status, 200);
    assert.equal(second.body.active, false);
  });

  it('PATCH с пустым телом и PATCH несуществующего -> 400 / 404', async () => {
    const empty = await ctx.authAgent(token).patch(`/api/numbers/${createdId}`).send({});
    assert.equal(empty.status, 400);

    const missing = await ctx.authAgent(token).patch('/api/numbers/megafon-ghost').send({ active: true });
    assert.equal(missing.status, 404);
  });

  it('PATCH не сбрасывает непереданные поля (дефолты только при создании)', async () => {
    const created = await ctx
      .authAgent(token)
      .post('/api/numbers')
      .send({ number: '+7 965 001-00-01', basePrice: 2000, discountPercent: 10, category: 'простые' });
    assert.equal(created.status, 201);
    const id = created.body.id as string;

    // патч только тегов не должен обнулять active / discountPercent / manualPrice
    const patched = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ tags: ['только-теги'] });
    assert.equal(patched.status, 200);
    assert.deepEqual(patched.body.tags, ['только-теги']);
    assert.equal(patched.body.active, true, 'active не должен сбрасываться в дефолт');
    assert.equal(patched.body.discountPercent, 10, 'скидка не должна сбрасываться');

    // ручную цену можно выставить и явно снять (null)
    const priced = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ manualPrice: 777 });
    assert.equal(priced.body.finalPrice, 777);
    const cleared = await ctx.authAgent(token).patch(`/api/numbers/${id}`).send({ manualPrice: null });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.body.manualPrice, null);
    assert.equal(cleared.body.finalPrice, 1800, 'после снятия ручной цены снова работает скидка 10%');

    await ctx.authAgent(token).delete(`/api/numbers/${id}`);
  });

  it('DELETE /api/numbers/:id без токена -> 401, с токеном -> 200 и номер исчезает', async () => {
    const denied = await request(ctx.app).delete(`/api/numbers/${createdId}`);
    assert.equal(denied.status, 401);

    const removed = await ctx.authAgent(token).delete(`/api/numbers/${createdId}`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.ok, true);

    const after = await request(ctx.app).get(`/api/numbers/${createdId}`);
    assert.equal(after.status, 404);
  });
});

describe('тарифы', () => {
  let tariffId = '';

  it('GET /api/tariffs отдаёт 12 тарифов без поля formats', async () => {
    const res = await request(ctx.app).get('/api/tariffs');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 12);
    const hits = findForbiddenKeys(res.body, ['formats', 'format']);
    assert.deepEqual(hits, [], `в ответе есть запрещённые поля: ${hits.join(', ')}`);
  });

  it('у тарифа есть popular (бейдж-хит), пакеты с «Безлимит»', async () => {
    const res = await request(ctx.app).get('/api/tariffs').query({ popular: 'true' });
    assert.equal(res.status, 200);
    assert.ok(res.body.total >= 1);
    for (const tariff of res.body.items) assert.equal(tariff.popular, true);

    const unlim = await request(ctx.app).get('/api/tariffs/mf-unlim');
    assert.equal(unlim.status, 200);
    assert.equal(unlim.body.packages[0].internetGb, 'Безлимит');
    assert.equal(unlim.body.packages[0].minutes, 'Безлимит');
  });

  it('POST /api/tariffs без токена -> 401', async () => {
    const res = await request(ctx.app).post('/api/tariffs').send(sampleTariff);
    assert.equal(res.status, 401);
  });

  it('POST /api/tariffs без пакетов -> 400 (валидация)', async () => {
    const res = await ctx
      .authAgent(token)
      .post('/api/tariffs')
      .send({ ...sampleTariff, packages: [] });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('POST /api/tariffs с полем formats отклоняется (400)', async () => {
    const res = await ctx
      .authAgent(token)
      .post('/api/tariffs')
      .send({ ...sampleTariff, formats: ['eSIM'] });
    assert.equal(res.status, 400);
  });

  it('POST /api/tariffs создаёт тариф -> 201, пакеты с id', async () => {
    const res = await ctx.authAgent(token).post('/api/tariffs').send(sampleTariff);
    assert.equal(res.status, 201);
    assert.equal(res.body.name, 'МегаФон Тестовый');
    assert.equal(res.body.price, 540);
    assert.equal(res.body.packages.length, 2);
    assert.ok(res.body.packages[0].id);
    assert.equal(res.body.packages[0].sms, 300);
    assert.equal(res.body.packages[1].sms, 'Безлимит');
    assert.equal(res.body.packages[1].priceAddon, 120);
    assert.ok(!('formats' in res.body));
    tariffId = res.body.id as string;
  });

  it('PATCH /api/tariffs/:id меняет цены и хит', async () => {
    const res = await ctx
      .authAgent(token)
      .patch(`/api/tariffs/${tariffId}`)
      .send({ price: 777, oldPrice: 999, popular: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.price, 777);
    assert.equal(res.body.oldPrice, 999);
    assert.equal(res.body.popular, true);
  });

  it('PATCH тарифа не сбрасывает переданное ранее и не навязывает дефолты', async () => {
    // active=false ставим первым патчем, вторым патчем меняем только цену
    const off = await ctx.authAgent(token).patch(`/api/tariffs/${tariffId}`).send({ active: false });
    assert.equal(off.status, 200);
    assert.equal(off.body.active, false);

    const priceOnly = await ctx.authAgent(token).patch(`/api/tariffs/${tariffId}`).send({ price: 888 });
    assert.equal(priceOnly.status, 200);
    assert.equal(priceOnly.body.price, 888);
    assert.equal(priceOnly.body.active, false, 'active не должен сброситься в true');
    assert.equal(priceOnly.body.popular, true, 'popular не должен сброситься в false');
    assert.equal(priceOnly.body.oldPrice, 999, 'oldPrice не должен сброситься в null');
    assert.equal(priceOnly.body.packages.length, 2, 'пакеты не должны теряться');

    await ctx.authAgent(token).patch(`/api/tariffs/${tariffId}`).send({ active: true });
  });

  it('DELETE /api/tariffs/:id удаляет тариф', async () => {
    const res = await ctx.authAgent(token).delete(`/api/tariffs/${tariffId}`);
    assert.equal(res.status, 200);

    const list = await request(ctx.app).get('/api/tariffs');
    assert.equal(list.body.total, 12);

    const again = await ctx.authAgent(token).delete(`/api/tariffs/${tariffId}`);
    assert.equal(again.status, 404);
  });
});

describe('заказы', () => {
  let orderId = '';
  const customer = {
    name: 'Иван Петров',
    phone: '+7 916 111-22-33',
    email: 'ivan@example.com',
    delivery: 'eSIM',
    city: 'Москва',
  };

  it('POST /api/orders без валидных данных -> 400', async () => {
    const res = await request(ctx.app)
      .post('/api/orders')
      .send({ customer: { ...customer, email: 'bad-email' }, items: [] });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('POST /api/orders с несуществующим товаром -> 404', async () => {
    const res = await request(ctx.app)
      .post('/api/orders')
      .send({ customer, items: [{ kind: 'number', id: 'nope', qty: 1 }] });
    assert.equal(res.status, 404);
  });

  it('POST /api/orders считает итог на сервере по актуальным ценам', async () => {
    // megafon-3333333: 12900 * (1 - 0.17) = 10707; mf-optimum: 599 x 2
    const res = await request(ctx.app)
      .post('/api/orders')
      .send({
        customer,
        items: [
          { kind: 'number', id: 'megafon-3333333', qty: 1 },
          { kind: 'tariff', id: 'mf-optimum', qty: 2 },
        ],
      });
    assert.equal(res.status, 201);
    assert.match(res.body.id, /^MT-[A-Z0-9]{4}$/);
    assert.equal(res.body.items[0].unitPrice, 10707);
    assert.equal(res.body.items[1].lineTotal, 1198);
    assert.equal(res.body.total, 10707 + 1198);
    assert.equal(res.body.customer.delivery, 'eSIM');
    assert.equal(res.body.items[0].title, '+7 926 333-33-33');
    orderId = res.body.id as string;
  });

  it('итог заказа игнорирует присланные клиентом цены', async () => {
    const res = await request(ctx.app)
      .post('/api/orders')
      .send({ customer, items: [{ kind: 'tariff', id: 'mf-kids', qty: 1, price: 1 }], total: 1 });
    // лишние ключи в позиции/теле отклоняются — значит подменить сумму нельзя
    assert.equal(res.status, 400);
  });

  it('qty > 1 для номера -> 400', async () => {
    const res = await request(ctx.app)
      .post('/api/orders')
      .send({ customer, items: [{ kind: 'number', id: 'megafon-9999999', qty: 2 }] });
    assert.equal(res.status, 400);
  });

  it('GET /api/orders без токена -> 401', async () => {
    const res = await request(ctx.app).get('/api/orders');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('GET /api/orders с токеном отдаёт заказ и сумму всех заказов', async () => {
    const res = await ctx.authAgent(token).get('/api/orders');
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].id, orderId);
    assert.equal(res.body.totalSum, 11905);
  });

  it('DELETE /api/orders/:id удаляет заказ', async () => {
    const denied = await request(ctx.app).delete(`/api/orders/${orderId}`);
    assert.equal(denied.status, 401);

    const removed = await ctx.authAgent(token).delete(`/api/orders/${orderId}`);
    assert.equal(removed.status, 200);

    const list = await ctx.authAgent(token).get('/api/orders');
    assert.equal(list.body.items.length, 0);

    const again = await ctx.authAgent(token).delete(`/api/orders/${orderId}`);
    assert.equal(again.status, 404);
  });
});

describe('заказы: статусы, завершение и история', () => {
  const customer = {
    name: 'Ольга Заказчикова',
    phone: '+7 916 555-44-33',
    email: 'olga@example.com',
    delivery: 'eSIM',
    city: 'Москва',
  };
  let newOrderId = '';
  let secondOrderId = '';

  /** Создаёт заказ на один тариф mf-kids (300 ₽), customer можно переопределить. */
  function createOrder(customerExtra: Record<string, unknown> = {}) {
    return request(ctx.app)
      .post('/api/orders')
      .send({
        customer: { ...customer, ...customerExtra },
        items: [{ kind: 'tariff', id: 'mf-kids', qty: 1 }],
      });
  }

  it('POST /api/orders с невалидным preferredContact -> 400 VALIDATION_ERROR', async () => {
    const res = await createOrder({ preferredContact: 'sms' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const details = res.body.error.details as Array<{ path: string }>;
    assert.ok(
      details.some((detail) => detail.path.includes('preferredContact')),
      `ожидали ошибку по полю preferredContact, получили: ${JSON.stringify(details)}`,
    );
  });

  it('новый заказ: status=new, completedAt=null, preferredContact по умолчанию call', async () => {
    const res = await createOrder();
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.status, 'new');
    assert.equal(res.body.completedAt, null);
    assert.equal(res.body.customer.preferredContact, 'call');
    newOrderId = res.body.id as string;
  });

  it('preferredContact из витрины сохраняется (telegram)', async () => {
    const res = await createOrder({ preferredContact: 'telegram' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.customer.preferredContact, 'telegram');
    secondOrderId = res.body.id as string;
  });

  it('GET /api/orders?status=new отдаёт только новые заказы и счётчики', async () => {
    const res = await ctx.authAgent(token).get('/api/orders').query({ status: 'new' });
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 2);
    for (const order of res.body.items) assert.equal(order.status, 'new');
    assert.deepEqual(res.body.counts, { new: 2, completed: 0 });
    assert.equal(res.body.totalSum, 600); // mf-kids 300 ₽ × 2 заказа
  });

  it('GET /api/orders без фильтра и status=all отдают все; неизвестный статус -> 400', async () => {
    const all = await ctx.authAgent(token).get('/api/orders');
    assert.equal(all.status, 200);
    assert.equal(all.body.items.length, 2);

    const explicitAll = await ctx.authAgent(token).get('/api/orders').query({ status: 'all' });
    assert.equal(explicitAll.status, 200);
    assert.equal(explicitAll.body.items.length, 2);

    const invalid = await ctx.authAgent(token).get('/api/orders').query({ status: 'archived' });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
  });

  it('PATCH /api/orders/:id/complete без токена -> 401', async () => {
    const res = await request(ctx.app).patch(`/api/orders/${newOrderId}/complete`);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('PATCH /api/orders/:id/complete завершает заказ: completed + completedAt', async () => {
    const res = await ctx.authAgent(token).patch(`/api/orders/${newOrderId}/complete`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.id, newOrderId);
    assert.equal(res.body.status, 'completed');
    assert.equal(typeof res.body.completedAt, 'string');
    assert.ok(!Number.isNaN(Date.parse(res.body.completedAt as string)), 'completedAt должен быть ISO-датой');
  });

  it('повторное завершение заказа -> 409 CONFLICT', async () => {
    const res = await ctx.authAgent(token).patch(`/api/orders/${newOrderId}/complete`);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'CONFLICT');
  });

  it('завершение несуществующего заказа -> 404 NOT_FOUND', async () => {
    const res = await ctx.authAgent(token).patch('/api/orders/MT-GHOST/complete');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  it('завершённый заказ уходит из status=new и появляется в status=completed', async () => {
    const completed = await ctx.authAgent(token).get('/api/orders').query({ status: 'completed' });
    assert.equal(completed.status, 200);
    assert.equal(completed.body.items.length, 1);
    assert.equal(completed.body.items[0].id, newOrderId);
    assert.deepEqual(completed.body.counts, { new: 1, completed: 1 });

    const fresh = await ctx.authAgent(token).get('/api/orders').query({ status: 'new' });
    assert.equal(fresh.body.items.length, 1);
    assert.equal(fresh.body.items[0].id, secondOrderId);
  });

  it('GET /api/health отдаёт ordersNew/ordersCompleted', async () => {
    const res = await request(ctx.app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.counts.orders, 2);
    assert.equal(res.body.counts.ordersNew, 1);
    assert.equal(res.body.counts.ordersCompleted, 1);
  });

  it('GET /api/orders/:id по токену отдаёт завершённый заказ; без токена 401; неизвестный -> 404', async () => {
    const ok = await ctx.authAgent(token).get(`/api/orders/${newOrderId}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.status, 'completed');
    assert.equal(ok.body.customer.preferredContact, 'call');

    const denied = await request(ctx.app).get(`/api/orders/${newOrderId}`);
    assert.equal(denied.status, 401);

    const missing = await ctx.authAgent(token).get('/api/orders/MT-NOPE');
    assert.equal(missing.status, 404);
  });

  it('удалённый завершённый заказ исчезает из истории', async () => {
    const first = await ctx.authAgent(token).delete(`/api/orders/${newOrderId}`);
    assert.equal(first.status, 200);
    const second = await ctx.authAgent(token).delete(`/api/orders/${secondOrderId}`);
    assert.equal(second.status, 200);

    const completed = await ctx.authAgent(token).get('/api/orders').query({ status: 'completed' });
    assert.equal(completed.body.items.length, 0);
    const all = await ctx.authAgent(token).get('/api/orders');
    assert.equal(all.body.items.length, 0);
  });
});

describe('категории: справочник номеров', () => {
  let createdId = '';

  it('GET /api/categories отдаёт демо-категории', async () => {
    const res = await request(ctx.app).get('/api/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 3);
    const names = (res.body.items as Array<{ name: string }>).map((item) => item.name);
    assert.deepEqual(names, ['зеркальные', 'красивые', 'простые']);
  });

  it('POST /api/categories без токена -> 401', async () => {
    const res = await request(ctx.app).post('/api/categories').send({ name: 'серебро' });
    assert.equal(res.status, 401);
  });

  it('POST с коротким названием -> 400 VALIDATION_ERROR', async () => {
    const admin = await ctx.login('supersecret');
    const res = await request(ctx.app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: 'x' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('POST добавляет категорию, дубликат -> 409', async () => {
    const admin = await ctx.login('supersecret');
    const created = await request(ctx.app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: 'серебро' });
    assert.equal(created.status, 201);
    assert.equal(created.body.name, 'серебро');
    assert.equal(typeof created.body.id, 'string');
    createdId = created.body.id as string;

    const duplicate = await request(ctx.app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: 'Серебро' });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.error.code, 'CONFLICT');
  });

  it('номер нельзя создать в несуществующей категории', async () => {
    const admin = await ctx.login('supersecret');
    const res = await request(ctx.app)
      .post('/api/numbers')
      .set('Authorization', `Bearer ${admin}`)
      .send({ ...sampleNumber, category: 'нет-такой' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const paths = (res.body.error.details as Array<{ path: string }>).map((item) => item.path);
    assert.ok(paths.includes('category'));
  });

  it('непустую категорию удалить нельзя (409), пустую — можно', async () => {
    const admin = await ctx.login('supersecret');
    const inUse = await request(ctx.app)
      .delete('/api/categories/cat-1')
      .set('Authorization', `Bearer ${admin}`);
    assert.equal(inUse.status, 409);
    assert.equal(inUse.body.error.code, 'CONFLICT');

    const removed = await request(ctx.app)
      .delete(`/api/categories/${createdId}`)
      .set('Authorization', `Bearer ${admin}`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.ok, true);
  });
});

describe('витрина: карточки-карусель', () => {
  let createdId = '';

  const cardPayload = {
    number: '9991234567',
    tariffName: '  МегаФон Витрина  ',
    tariffPrice: 990,
    internetGb: 50,
    internetUnlimited: false,
    minutes: 0,
    minutesUnlimited: true,
    sms: 200,
    smsUnlimited: false,
    socialUnlimited: false,
    active: false,
  };

  it('GET /api/storefront-cards отдаёт три заглушки с СМС и порядком', async () => {
    const res = await request(ctx.app).get('/api/storefront-cards');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 3);
    const items = res.body.items as Array<Record<string, unknown>>;
    assert.equal(items[0]?.number, '+7 999 777-77-77');
    assert.equal(items[0]?.sms, 300);
    assert.equal(items[0]?.smsUnlimited, false);
    assert.equal(items[0]?.sortOrder, 0);
    assert.equal(items[1]?.sortOrder, 1);
    assert.ok(items.every((item) => typeof item.id === 'string'));
  });

  it('POST /api/storefront-cards без токена -> 401', async () => {
    const res = await request(ctx.app).post('/api/storefront-cards').send(cardPayload);
    assert.equal(res.status, 401);
  });

  it('POST с неверным номером и лишним полем -> 400', async () => {
    const admin = await ctx.login('supersecret');
    const badNumber = await request(ctx.app)
      .post('/api/storefront-cards')
      .set('Authorization', `Bearer ${admin}`)
      .send({ ...cardPayload, number: '+7 999 12' });
    assert.equal(badNumber.status, 400);
    assert.equal(badNumber.body.error.code, 'VALIDATION_ERROR');

    const extraKey = await request(ctx.app)
      .post('/api/storefront-cards')
      .set('Authorization', `Bearer ${admin}`)
      .send({ ...cardPayload, digits: '9991234567' });
    assert.equal(extraKey.status, 400);
  });

  it('POST создаёт карточку (номер нормализован), PUT обновляет', async () => {
    const admin = await ctx.login('supersecret');
    const created = await request(ctx.app)
      .post('/api/storefront-cards')
      .set('Authorization', `Bearer ${admin}`)
      .send({ ...cardPayload, sortOrder: 5 });
    assert.equal(created.status, 201);
    assert.equal(created.body.number, '+7 999 123-45-67');
    assert.equal(created.body.digits, '9991234567');
    assert.equal(created.body.tariffName, 'МегаФон Витрина');
    assert.equal(created.body.sms, 200);
    assert.equal(created.body.minutesUnlimited, true);
    assert.equal(created.body.sortOrder, 5);
    createdId = created.body.id as string;

    const updated = await request(ctx.app)
      .put(`/api/storefront-cards/${createdId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ ...cardPayload, tariffPrice: null, active: true });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.tariffPrice, null);
    assert.equal(updated.body.active, true);
  });

  it('DELETE удаляет карточку, повтор -> 404', async () => {
    const admin = await ctx.login('supersecret');
    const removed = await request(ctx.app)
      .delete(`/api/storefront-cards/${createdId}`)
      .set('Authorization', `Bearer ${admin}`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.ok, true);

    const again = await request(ctx.app)
      .delete(`/api/storefront-cards/${createdId}`)
      .set('Authorization', `Bearer ${admin}`);
    assert.equal(again.status, 404);

    const list = await request(ctx.app).get('/api/storefront-cards');
    assert.equal(list.body.total, 3);
  });
});

describe('сброс демо-данных (последним — возвращает базу к сидам)', () => {
  it('POST /api/reset без токена -> 401', async () => {
    const res = await request(ctx.app).post('/api/reset');
    assert.equal(res.status, 401);
  });

  it('POST /api/reset возвращает счётчики сидов, чистит заказы и сохраняет пароль', async () => {
    const res = await ctx.authAgent(token).post('/api/reset');
    assert.equal(res.status, 200);
    assert.equal(res.body.numbers, 24);
    assert.equal(res.body.tariffs, 12);

    // токен всё ещё валиден — пароль не сброшен
    const me = await ctx.authAgent(token).get('/api/auth/me');
    assert.equal(me.status, 200);

    // заказы очищены, добавленные в этом прогоне тарифы исчезли
    const orders = await ctx.authAgent(token).get('/api/orders');
    assert.equal(orders.body.items.length, 0);
    const tariffs = await request(ctx.app).get('/api/tariffs');
    assert.equal(tariffs.body.total, 12);
  });
});
