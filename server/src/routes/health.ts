import { Router } from 'express';
import type { AppDeps } from './index.js';

/** GET /api/health — публичная проверка живости (используется фронтом и e2e). */
export function createHealthRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const db = deps.db.db;
    res.json({
      status: 'ok',
      name: 'megaton-api',
      version: 1,
      uptimeSec: Math.round(process.uptime()),
      time: new Date().toISOString(),
      port: deps.config.port,
      storage: {
        driver: 'json-file',
        file: deps.db.file,
        ready: deps.db.isReady,
      },
      counts: {
        numbers: db.numbers.length,
        numbersActive: db.numbers.filter((n) => n.active).length,
        tariffs: db.tariffs.length,
        tariffsActive: db.tariffs.filter((t) => t.active).length,
        orders: db.orders.length,
      },
    });
  });

  return router;
}
