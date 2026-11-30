import { bootstrap, loadEnvFile } from './bootstrap.js';
import { hashPasswordSync } from './db/password.js';
import { log } from './lib/log.js';

/**
 * `npm run seed` — сброс demo-данных: номера/тарифы/заказы возвращаются к
 * сидам. Пароль администратора сохраняется, если не передан флаг --reset-password
 * (тогда вернётся дефолтный 'admin' или значение ADMIN_PASSWORD).
 */
async function main(): Promise<void> {
  await loadEnvFile();
  const resetPassword = process.argv.includes('--reset-password');
  const { db } = await bootstrap();

  if (resetPassword) {
    const { config } = await bootstrap();
    await db.mutate((data) => {
      data.settings.admin = {
        passwordHash: hashPasswordSync(config.adminPassword),
        updatedAt: new Date().toISOString(),
      };
    });
  }

  await db.reset({ keepPassword: !resetPassword });
  const data = db.db;
  log('seed', `база сброшена: ${data.numbers.length} номеров, ${data.tariffs.length} тарифов, заказов ${data.orders.length}`);
  log('seed', `файл: ${db.file}`);
  log('seed', resetPassword ? 'пароль администратора сброшен на дефолтный' : 'пароль администратора сохранён');
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error('[seed] ошибка:', error);
  process.exit(1);
});
