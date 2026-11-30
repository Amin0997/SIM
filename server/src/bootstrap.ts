import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Config } from './config.js';
import { createConfig } from './config.js';
import { JsonDb } from './db/json-db.js';
import { generateSecret } from './lib/tokens.js';
import { log } from './lib/log.js';

/**
 * Секрет для HMAC-токенов:
 *   1. env TOKEN_SECRET (в проде задаётся снаружи);
 *   2. файл <DATA_DIR>/.secret — создаётся при первом старте с правами 0o600,
 *      чтобы токены переживали перезапуск сервера.
 */
export async function resolveTokenSecret(config: Config): Promise<Config> {
  if (config.tokenSecret) return config;
  await mkdir(config.dataDir, { recursive: true });
  const secretFile = path.join(config.dataDir, '.secret');
  try {
    const existing = (await readFile(secretFile, 'utf8')).trim();
    if (existing.length >= 32) {
      config.tokenSecret = existing;
      return config;
    }
  } catch {
    // файла нет — создадим ниже
  }
  const secret = generateSecret();
  await writeFile(secretFile, `${secret}\n`, { encoding: 'utf8', mode: 0o600 });
  log('config', 'сгенерирован секрет подписи токенов в data/.secret');
  config.tokenSecret = secret;
  return config;
}

/** Подхватывает server/.env (Node >= 20.12 читает сам, иначе — вручную). */
export async function loadEnvFile(): Promise<void> {
  const envFile = path.resolve(process.cwd(), '.env');
  try {
    await stat(envFile);
  } catch {
    return;
  }
  try {
    process.loadEnvFile(envFile);
  } catch {
    // старый Node или битый .env — не критично, работаем на значениях по умолчанию
  }
}

/** Собирает конфиг + инициализированную базу (используется index.ts и скриптами). */
export async function bootstrap(overrides: Partial<Config> = {}): Promise<{ config: Config; db: JsonDb }> {
  const config = await resolveTokenSecret(createConfig(overrides));
  const db = JsonDb.fromConfig(config);
  await db.init();
  return { config, db };
}
