import assert from 'node:assert/strict';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { SEED_NUMBERS, SEED_TARIFFS } from '../src/data/seed.js';
import { createTestContext, findForbiddenKeys, freshInstance, restart, type TestContext } from './helpers.js';

/**
 * Персистентность: данные обязаны переживать «перезапуск» — новый инстанс
 * JsonDb/приложения читает тот же db.json и видит ранее записанные изменения.
 */

let ctx: TestContext;
let createdNumberId = '';

before(async () => {
  ctx = await createTestContext();
});

after(async () => {
  await ctx.close();
});

describe('сиды', () => {
  it('24 номера и 12 тарифов, без format/formats', async () => {
    assert.equal(SEED_NUMBERS.length, 24);
    assert.equal(SEED_TARIFFS.length, 12);
    const hits = findForbiddenKeys({ numbers: SEED_NUMBERS, tariffs: SEED_TARIFFS }, ['format', 'formats']);
    assert.deepEqual(hits, []);
  });

  it('у номеров согласованы digits/suffix/number, у тарифов есть пакеты и popular', async () => {
    const ids = new Set<string>();
    for (const number of SEED_NUMBERS) {
      assert.equal(number.digits.length, 10);
      assert.equal(number.suffix, number.digits.slice(-4));
      assert.equal(number.number.replace(/\D/g, ''), `7${number.digits}`);
      assert.ok(!ids.has(number.id), `дубликат id ${number.id}`);
      ids.add(number.id);
    }
    for (const tariff of SEED_TARIFFS) {
      assert.ok(tariff.packages.length >= 1, `${tariff.id} без пакетов`);
      assert.equal(typeof tariff.popular, 'boolean');
    }
    assert.ok(SEED_TARIFFS.some((t) => t.popular), 'должны быть тарифы-хиты');
  });

  it('у номеров есть boolean popular, популярных 4–6 и все они активны', async () => {
    for (const number of SEED_NUMBERS) {
      assert.equal(typeof number.popular, 'boolean', `у ${number.id} popular должен быть boolean`);
      if (number.popular) assert.equal(number.active, true, `${number.id} популярен, но не активен`);
    }
    const popular = SEED_NUMBERS.filter((number) => number.popular);
    assert.ok(
      popular.length >= 4 && popular.length <= 6,
      `популярных номеров должно быть 4–6, сейчас ${popular.length}`,
    );
  });
});

describe('db.json на диске', () => {
  it('файл создан при первом старте и содержит сиды и хэш пароля (без открытого пароля)', async () => {
    const info = await stat(ctx.dbFile);
    assert.ok(info.size > 1000, 'db.json неожиданно маленький');

    const raw = await readFile(ctx.dbFile, 'utf8');
    const parsed = JSON.parse(raw) as {
      version: number;
      numbers: unknown[];
      tariffs: unknown[];
      settings: { admin: { passwordHash: string } };
    };
    assert.equal(parsed.version, 1);
    assert.equal(parsed.numbers.length, 24);
    assert.equal(parsed.tariffs.length, 12);
    assert.equal(typeof parsed.settings.admin.passwordHash, 'string');
    assert.match(parsed.settings.admin.passwordHash, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    assert.ok(!raw.includes('"password":'), 'в файле не должно быть открытого пароля');
    assert.ok(!raw.includes('\"format\"'), 'в файле не должно быть поля format');
    assert.ok(!raw.includes('\"formats\"'), 'в файле не должно быть поля formats');
  });

  it('в каталоге данных не остаётся временных .tmp-файлов (атомарная запись через rename)', async () => {
    const token = await ctx.login();
    await request(ctx.app)
      .post('/api/numbers')
      .set('Authorization', `Bearer ${token}`)
      .send({ number: '+7 977 555-44-33', basePrice: 4200, category: 'простые' })
      .expect(201);

    const files = await readdir(ctx.dataDir);
    assert.deepEqual(files.filter((f) => f.endsWith('.tmp')), []);
  });
});

describe('persistence после перезапуска', () => {
  it('созданный номер и заказ читаются новым инстансом приложения', async () => {
    // Каждый тест блока получает СВЕЖИЙ инстанс поверх того же файла: смена
    // пароля в предыдущем тесте не должна влиять на локальную authMiddleware.
    ctx = await freshInstance(ctx);
    const token = await ctx.login();
    const agent = ctx.authAgent(token);

    const created = await agent
      .post('/api/numbers')
      .send({ number: '+7 999 000-11-22', basePrice: 3000, discountPercent: 10, category: 'красивые', tags: 'тест, persist', popular: true })
      .expect(201);
    createdNumberId = created.body.id as string;
    assert.deepEqual(created.body.tags, ['тест', 'persist']);
    assert.equal(created.body.popular, true);

    const order = await request(ctx.app)
      .post('/api/orders')
      .send({
        customer: {
          name: 'Мария Иванова',
          phone: '+7 903 000-00-00',
          email: 'maria@example.com',
          delivery: 'салон',
          city: 'Санкт-Петербург',
        },
        items: [{ kind: 'number', id: createdNumberId, qty: 1 }],
      });
    assert.equal(order.status, 201, JSON.stringify(order.body));
    assert.equal(order.body.total, 2700);

    // --- «перезапуск»: новая JsonDb + новый Express поверх того же каталога ---
    ctx = await restart(ctx);

    const fromPublic = await request(ctx.app).get(`/api/numbers/${createdNumberId}`);
    assert.equal(fromPublic.status, 200);
    assert.equal(fromPublic.body.number, '+7 999 000-11-22');
    assert.equal(fromPublic.body.popular, true, 'popular переживает рестарт');

    // токен старых сессий тоже валиден после рестарта (секрет сохраняется в data/.secret)
    const orders = await ctx.authAgent(token).get('/api/orders');
    assert.equal(orders.status, 200);
    assert.equal(orders.body.items.length, 1);
    assert.equal(orders.body.items[0].customer.city, 'Санкт-Петербург');
    assert.equal(orders.body.totalSum, 2700);
  });

  it('persistence: изменения тарифов и пароля переживают рестарт', async () => {
    ctx = await freshInstance(ctx);
    let token = await ctx.login();
    const patched = await ctx
      .authAgent(token)
      .patch('/api/tariffs/mf-router')
      .send({ price: 1234, popular: true })
      .expect(200);
    assert.equal(patched.body.price, 1234);

    const changed = await ctx
      .authAgent(token)
      .post('/api/auth/change-password')
      .send({ currentPassword: 'admin', newPassword: 'after-restart' })
      .expect(200);
    token = changed.body.token as string;

    ctx = await restart(ctx);

    const fromPublic = await request(ctx.app).get('/api/tariffs/mf-router');
    assert.equal(fromPublic.status, 200);
    assert.equal(fromPublic.body.price, 1234);
    assert.equal(fromPublic.body.popular, true);

    // старый пароль больше не работает, новый — работает
    const oldLogin = await request(ctx.app).post('/api/auth/login').send({ password: 'admin' });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request(ctx.app).post('/api/auth/login').send({ password: 'after-restart' });
    assert.equal(newLogin.status, 200);

    // возвращаем пароль к admin: после рестарта нужен токен от нового пароля
    const restored = await request(ctx.app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${newLogin.body.token}`)
      .send({ newPassword: 'admin' })
      .expect(200);
    assert.equal(restored.body.ok, true);
  });

  it('завершённый заказ и preferredContact переживают рестарт', async () => {
    ctx = await freshInstance(ctx);
    const token = await ctx.login();

    const created = await request(ctx.app)
      .post('/api/orders')
      .send({
        customer: {
          name: 'Сергей Завершённый',
          phone: '+7 905 111-22-33',
          email: 'sergey@example.com',
          delivery: 'салон',
          city: 'Екатеринбург',
          preferredContact: 'whatsapp',
        },
        items: [{ kind: 'tariff', id: 'mf-start', qty: 1 }],
      });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const orderId = created.body.id as string;
    assert.equal(created.body.status, 'new');
    assert.equal(created.body.customer.preferredContact, 'whatsapp');

    const completed = await ctx.authAgent(token).patch(`/api/orders/${orderId}/complete`);
    assert.equal(completed.status, 200);
    const completedAt = completed.body.completedAt as string;
    assert.ok(completedAt);

    // --- «перезапуск» ---
    ctx = await restart(ctx);

    const history = await ctx.authAgent(token).get('/api/orders').query({ status: 'completed' });
    assert.equal(history.status, 200);
    const fromHistory = (history.body.items as Array<Record<string, unknown>>).find(
      (order) => order.id === orderId,
    );
    assert.ok(fromHistory, 'завершённый заказ должен остаться в истории после рестарта');
    assert.equal(fromHistory.status, 'completed');
    assert.equal(fromHistory.completedAt, completedAt);
    assert.equal((fromHistory.customer as Record<string, unknown>).preferredContact, 'whatsapp');

    const active = await ctx.authAgent(token).get('/api/orders').query({ status: 'new' });
    assert.ok(
      !(active.body.items as Array<{ id: string }>).some((order) => order.id === orderId),
      'завершённого заказа не должно быть среди новых',
    );

    // статус и дата лежат в файле на диске
    const raw = JSON.parse(await readFile(ctx.dbFile, 'utf8')) as { orders: Array<Record<string, unknown>> };
    const stored = raw.orders.find((order) => order.id === orderId);
    assert.equal(stored?.status, 'completed');
    assert.equal(stored?.completedAt, completedAt);
  });

  it('удаления тоже сохраняются: удалённый номер пропадает после рестарта', async () => {
    ctx = await freshInstance(ctx);
    const token = await ctx.login();
    // берём номер, который точно есть (сид), чтобы тест не зависел от предыдущих
    const target = 'megafon-7777777';
    const before = await request(ctx.app).get(`/api/numbers/${target}`);
    assert.equal(before.status, 200);
    await ctx.authAgent(token).delete(`/api/numbers/${target}`).expect(200);

    ctx = await restart(ctx);
    const res = await request(ctx.app).get(`/api/numbers/${target}`);
    assert.equal(res.status, 404);
  });
});

describe('устойчивость хранилища', () => {
  it('битый db.json: файл уходит в карантин, база пересоздаётся из сидов', async () => {
    await writeFile(ctx.dbFile, '{ это не json', 'utf8');

    ctx = await restart(ctx);
    const health = await request(ctx.app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.counts.numbers, 24);

    const files = await readdir(ctx.dataDir);
    const backups = files.filter((f) => f.includes('.corrupt-'));
    assert.equal(backups.length, 1, 'битый файл должен быть сохранён как db.json.corrupt-*');
    assert.equal(await readFile(path.join(ctx.dataDir, backups[0] as string), 'utf8'), '{ это не json');

    const loginAfterRecovery = await request(ctx.app).post('/api/auth/login').send({ password: 'admin' });
    assert.equal(loginAfterRecovery.status, 200);
  });

  it('старый файл с format/formats мигрируется — поля вырезаются', async () => {
    await ctx.db.mutate((db) => {
      db.numbers.push({
        id: 'legacy-1',
        number: '+7 900 100-10-01',
        digits: '9001001001',
        suffix: '1001',
        basePrice: 5000,
        discountPercent: 0,
        manualPrice: null,
        category: 'зеркальные',
        tags: ['legacy'],
        popular: false,
        active: true,
        createdAt: new Date().toISOString(),
      });
    });

    const raw = JSON.parse(await readFile(ctx.dbFile, 'utf8')) as Record<string, unknown>;
    const numbers = raw.numbers as Array<Record<string, unknown>>;
    const legacy = numbers.find((n) => n.id === 'legacy-1');
    assert.ok(legacy);
    legacy.format = 'eSIM'; // как это выглядело в старой версии
    delete legacy.popular; // поля popular в старой версии ещё не было
    (raw.tariffs as Array<Record<string, unknown>>)[0]!.formats = ['eSIM', 'салон'];
    await writeFile(ctx.dbFile, JSON.stringify(raw), 'utf8');

    ctx = await restart(ctx);
    const res = await request(ctx.app).get('/api/numbers/legacy-1');
    assert.equal(res.status, 200);
    assert.ok(!('format' in res.body));
    assert.equal(res.body.popular, false, 'старой записи без popular подставляется false');

    const stored = await readFile(ctx.dbFile, 'utf8');
    assert.ok(!stored.includes('"format"'), 'format должен быть вырезан из файла при миграции');
    assert.ok(!stored.includes('"formats"'), 'formats должен быть вырезан из файла при миграции');
  });

  it('старые заказы без status/completedAt/preferredContact мигрируют при чтении', async () => {
    // Пишем «старый» db.json: заказы из версии без жизненного цикла.
    const parsed = JSON.parse(await readFile(ctx.dbFile, 'utf8')) as Record<string, unknown>;
    parsed.orders = [
      {
        id: 'MT-LEGACY',
        createdAt: '2025-01-05T10:00:00.000Z',
        items: [
          { kind: 'tariff', id: 'mf-lite', qty: 1, title: 'МегаФон Лайт', unitPrice: 350, lineTotal: 350 },
        ],
        total: 350,
        customer: {
          name: 'Старый Покупатель',
          phone: '+7 900 000-00-00',
          email: 'legacy@example.com',
          delivery: 'салон',
          city: 'Самара',
        },
      },
      {
        id: 'MT-LEGACY-DONE',
        createdAt: '2025-01-06T10:00:00.000Z',
        items: [{ kind: 'number', id: 'megafon-7777777', qty: 1, title: '+7 925 777-77-77', unitPrice: 24900, lineTotal: 24900 }],
        total: 24900,
        customer: {
          name: 'Завершённый Покупатель',
          phone: '+7 900 111-22-33',
          email: 'done@example.com',
          delivery: 'eSIM',
          city: 'Москва',
        },
        // статус уже есть, а completedAt и preferredContact — нет
        status: 'completed',
      },
    ];
    await writeFile(ctx.dbFile, JSON.stringify(parsed), 'utf8');

    ctx = await restart(ctx);
    const token = await ctx.login();

    const legacy = await ctx.authAgent(token).get('/api/orders/MT-LEGACY');
    assert.equal(legacy.status, 200);
    assert.equal(legacy.body.status, 'new', 'старый заказ без статуса считается новым');
    assert.equal(legacy.body.completedAt, null);
    assert.equal(legacy.body.customer.preferredContact, 'call');

    const done = await ctx.authAgent(token).get('/api/orders/MT-LEGACY-DONE');
    assert.equal(done.status, 200);
    assert.equal(done.body.status, 'completed');
    assert.equal(typeof done.body.completedAt, 'string', 'завершённому заказу подставляется дата');
    assert.equal(done.body.customer.preferredContact, 'call');

    const health = await request(ctx.app).get('/api/health');
    assert.equal(health.body.counts.ordersNew, 1);
    assert.equal(health.body.counts.ordersCompleted, 1);

    // миграция записана на диск, а поля не потерялись
    const storedRaw = JSON.parse(await readFile(ctx.dbFile, 'utf8')) as {
      orders: Array<Record<string, unknown>>;
    };
    const storedLegacy = storedRaw.orders.find((order) => order.id === 'MT-LEGACY');
    assert.equal(storedLegacy?.status, 'new');
    assert.equal(storedLegacy?.completedAt, null);
    assert.equal((storedLegacy?.customer as Record<string, unknown>).preferredContact, 'call');
  });
});
