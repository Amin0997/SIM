import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { createConfig, type Config } from '../src/config.js';
import { JsonDb } from '../src/db/json-db.js';
import { createApp } from '../src/routes/index.js';

/**
 * Тестовый харнесс: поднимает приложение Express 5 против ОТДЕЛЬНОЙ временной
 * папки данных (в тестовый модуль Db не пишет), плюс удобные хелперы.
 */

export interface TestContext {
  app: Express;
  db: JsonDb;
  config: Config;
  dataDir: string;
  dbFile: string;
  /** Логин администратора с дефолтным паролем, возвращает Bearer-токен. */
  login(password?: string): Promise<string>;
  /** Авторизованный агент supertest. */
  authAgent(token: string): ReturnType<typeof request.agent>;
  /** Сырой текст db.json. */
  rawDb(): Promise<string>;
  close(): Promise<void>;
}

export async function createTestContext(options: { dataDir?: string } = {}): Promise<TestContext> {
  const dataDir = options.dataDir ?? (await mkdtemp(path.join(os.tmpdir(), 'megaton-test-')));
  const config = createConfig({
    dataDir,
    tokenSecret: 'test-secret-do-not-use-in-production-0123456789',
    adminPassword: 'admin',
    logging: false,
    corsOrigin: '*',
    seedDemo: true,
  });
  // NODE_ENV=test отключает лог запросов (см. src/lib/log.ts); операции при этом
  // полезны в отчёте прогона, поэтому включаем их явно.
  process.env.SERVER_LOG ??= '1';
  const db = new JsonDb({
    dataDir: config.dataDir,
    adminPassword: config.adminPassword,
    seedDemo: config.seedDemo,
  });
  const { app } = await createApp({ db, config });

  const ctx: TestContext = {
    app,
    db,
    config,
    dataDir,
    dbFile: config.dbFile,
    async login(password = 'admin') {
      const res = await request(app).post('/api/auth/login').send({ password });
      if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
      return res.body.token as string;
    },
    authAgent(token: string) {
      const agent = request.agent(app);
      agent.set('Authorization', `Bearer ${token}`);
      return agent;
    },
    rawDb() {
      return readFile(config.dbFile, 'utf8');
    },
    async close() {
      await rm(dataDir, { recursive: true, force: true });
    },
  };
  return ctx;
}

/**
 * Имитация перезапуска процесса: новый клиент + принудительное перечитывание
 * файла (reload), чтобы тесты не видели закешированное состояние в памяти.
 * Секрет токенов тот же — проверяем, что сессия переживает рестарт.
 */
export async function restart(ctx: TestContext): Promise<TestContext> {
  const db = new JsonDb({
    dataDir: ctx.dataDir,
    adminPassword: ctx.config.adminPassword,
    seedDemo: ctx.config.seedDemo,
  });
  await db.reload();
  const { app } = await createApp({ db, config: ctx.config });
  return { ...ctx, db, app };
}

/**
 * Свежий инстанс поверх того же каталога. Каждый тест получает собственный
 * инстанс, чтобы смена пароля/счётчики в статистике одного теста не влияли на
 * состояние памяти (и на «ревокацию» токенов) других тестов.
 */
export async function freshInstance(ctx: TestContext): Promise<TestContext> {
  return restart(ctx);
}

/** Рекурсивная проверка: нет ли где-то в объекте ключей format/formats. */
export function findForbiddenKeys(value: unknown, keys = ['format', 'formats'], pathPrefix = ''): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => hits.push(...findForbiddenKeys(item, keys, `${pathPrefix}[${index}]`)));
    return hits;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, nested] of Object.entries(value)) {
      const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      if (keys.includes(key)) hits.push(nextPath);
      hits.push(...findForbiddenKeys(nested, keys, nextPath));
    }
  }
  return hits;
}

export const sampleNumber = {
  number: '+7 966 123-45-67',
  basePrice: 7500,
  discountPercent: 20,
  category: 'красивые',
  tags: ['лесенка', 'тест'],
  description: 'Номер из теста API',
  popular: false,
  active: true,
};

export const sampleTariff = {
  name: 'МегаФон Тестовый',
  price: 540,
  oldPrice: 640,
  description: 'Тариф для тестов',
  packages: [
    { title: 'Основной', internetGb: 25, minutes: 500, sms: 300, socialUnlimited: true } as const,
    { title: 'Турбо', internetGb: 10, minutes: 0, sms: 'Безлимит', socialUnlimited: false, priceAddon: 120 } as const,
  ],
  popular: false,
  active: true,
};
