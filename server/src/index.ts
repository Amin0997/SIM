import type { AddressInfo } from 'node:net';
import { bootstrap, loadEnvFile } from './bootstrap.js';
import { createApp } from './routes/index.js';
import { log } from './lib/log.js';

/** Точка входа: поднимает HTTP-сервер на PORT (по умолчанию 4001). */
async function main(): Promise<void> {
  await loadEnvFile();
  const { config, db } = await bootstrap();
  const { app } = await createApp({ db, config });

  const server = app.listen(config.port, config.host, () => {
    const address = server.address() as AddressInfo | null;
    log('server', `MegaTon API слушает http://${config.host}:${address?.port ?? config.port}`);
    log('server', `база данных: ${db.file}`);
    log('server', `CORS: ${config.corsOrigin === '*' ? '*' : config.corsOrigin.join(', ')}`);
  });

  const shutdown = (signal: string) => {
    log('server', `получен ${signal}, останавливаюсь`);
    server.close(() => process.exit(0));
    // страховка, если keep-alive соединения не закрываются
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error('[server] не удалось запуститься:', error);
  process.exit(1);
});
