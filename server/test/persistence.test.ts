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
      .send({ number: '+7 999 000-11-22', basePrice: 3000, discountPercent: 10, category: 'красивые', tags: 'тест, persist' })
      .expect(201);
    createdNumberId = created.body.id as string;
    assert.deepEqual(created.body.tags, ['тест', 'persist']);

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
        active: true,
        createdAt: new Date().toISOString(),
      });
    });

    const raw = JSON.parse(await readFile(ctx.dbFile, 'utf8')) as Record<string, unknown>;
    const numbers = raw.numbers as Array<Record<string, unknown>>;
    const legacy = numbers.find((n) => n.id === 'legacy-1');
    assert.ok(legacy);
    legacy.format = 'eSIM'; // как это выглядело в старой версии
    (raw.tariffs as Array<Record<string, unknown>>)[0]!.formats = ['eSIM', 'салон'];
    await writeFile(ctx.dbFile, JSON.stringify(raw), 'utf8');

    ctx = await restart(ctx);
    const res = await request(ctx.app).get('/api/numbers/legacy-1');
    assert.equal(res.status, 200);
    assert.ok(!('format' in res.body));

    const stored = await readFile(ctx.dbFile, 'utf8');
    assert.ok(!stored.includes('"format"'), 'format должен быть вырезан из файла при миграции');
    assert.ok(!stored.includes('"formats"'), 'formats должен быть вырезан из файла при миграции');
  });
});
