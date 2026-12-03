import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Настройки сервера. Все значения читаются из окружения (переменные можно
 * задать и через server/.env — см. `loadEnvFile` в index.ts).
 */

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
/** Корень пакета server/ (src/ в dev, dist/ после сборки — поднимаемся на уровень выше). */
export const SERVER_ROOT = path.resolve(moduleDir, '..');

function envStr(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw !== undefined && raw.trim() !== '' ? raw.trim() : fallback;
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseOrigins(raw: string): string[] | '*' {
  if (raw.trim() === '*' || raw.trim() === '') return '*';
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export interface Config {
  port: number;
  host: string;
  /** Каталог с db.json. */
  dataDir: string;
  /** Полный путь к JSON-базе. */
  dbFile: string;
  /** '*' или список origin'ов из CORS_ORIGIN (через запятую). */
  corsOrigin: string[] | '*';
  /** Секрет для HMAC-подписи токенов. На dev генерируется и хранится в data/.secret. */
  tokenSecret: string;
  /** Время жизни токена, часы. */
  tokenTtlHours: number;
  /** Пароль администратора, который проставляется при пересеве (не влияет на существующую базу). */
  adminPassword: string;
  /** Писать логи операций в консоль. */
  logging: boolean;
  /** Тесты: создавать базу с демо-каталогом (24 номера/12 тарифов). */
  seedDemo?: boolean;
}

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5180',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5180',
  // Vite сам двигает порт, если занят: 5175..5199
  ...Array.from({ length: 25 }, (_, i) => `http://localhost:${5175 + i}`),
];

/**
 * @param overrides точечные переопределения (используются в тестах/скриптах).
 *   `loadBearers` — тесты передают отдельный dataDir и секрет.
 */
export function createConfig(overrides: Partial<Config> = {}): Config {
  const dataDir = overrides.dataDir ?? path.resolve(SERVER_ROOT, envStr('DATA_DIR', 'data'));
  const corsRaw = process.env.CORS_ORIGIN;
  const fileSecret = process.env.TOKEN_SECRET;
  const base: Config = {
    port: envInt('PORT', 4001),
    host: envStr('HOST', '127.0.0.1'),
    dataDir,
    dbFile: path.join(dataDir, 'db.json'),
    corsOrigin:
      corsRaw === undefined || corsRaw.trim() === ''
        ? DEFAULT_CORS_ORIGINS
        : parseOrigins(corsRaw),
    tokenSecret: fileSecret ?? '',
    tokenTtlHours: envInt('TOKEN_TTL_HOURS', 12),
    adminPassword: envStr('ADMIN_PASSWORD', 'admin'),
    logging: process.env.NODE_ENV !== 'test',
    seedDemo: process.env.SEED_DEMO === '1',
  };
  return { ...base, ...overrides, dataDir, dbFile: overrides.dbFile ?? base.dbFile };
}

export const config: Config = createConfig();
