import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { Config } from '../config.js';
import type { JsonDb } from '../db/json-db.js';
import { errorHandler, notFoundHandler } from '../lib/errors.js';
import { corsMiddleware } from './middleware/cors.js';
import { requestLogger, requestStats } from './middleware/request-log.js';
import { requireAdmin } from './middleware/auth.js';
import { createAuthRouter } from './auth.js';
import { createHealthRouter } from './health.js';
import { createNumbersRouter } from './numbers.js';
import { createTariffsRouter } from './tariffs.js';
import { createOrdersRouter } from './orders.js';
import { createStorefrontCardsRouter } from './storefront-cards.js';
import { createCategoriesRouter } from './categories.js';

/** Общие зависимости приложения — прокидываем во все роутеры. */
export interface AppDeps {
  db: JsonDb;
  config: Config;
}

export interface BuiltApp {
  app: Express;
  deps: AppDeps;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      deps: AppDeps;
      /** Заполняется auth-middleware при успешной проверке Bearer-токена. */
      admin?: { sub: 'admin'; expiresAt: string; token: string };
    }
  }
}

/**
 * Создаёт Express-приложение. База должна быть уже инициализирована
 * (см. createApp — он делает init).
 */
export function buildApp(deps: AppDeps): Express {
  const app = express();
  app.disable('x-powered-by');

  // Доверяем только локальному прокси (Vite dev server), чтобы req.ip был осмысленным.
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '1mb' }));
  app.use(corsMiddleware(deps.config.corsOrigin));
  if (deps.config.logging) app.use(requestLogger);

  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.deps = deps;
    next();
  });
  app.use(requestStats(deps.db));

  // В dev-логе видно ЛЮБОЙ запрос, который не получил ответа за 10 с. Без этого
  // «зависший» маршрут молчит: supertest/браузер ждут, в консоли — тишина.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    const timer = setTimeout(() => {
      // eslint-disable-next-line no-console
      console.error('[hang] 10s без ответа:', req.method, req.originalUrl);
    }, 10_000);
    timer.unref?.();
    req.on('close', () => clearTimeout(timer));
    next();
  });

  // Роутеры монтируются как middleware (Express 5 корректно разбирает и
  // '/api/health' без параметров, и '/api/numbers/:id').
  app.use('/api/health', createHealthRouter(deps));
  app.use('/api/auth', createAuthRouter(deps));
  app.use('/api/numbers', createNumbersRouter(deps));
  app.use('/api/tariffs', createTariffsRouter(deps));
  app.use('/api/orders', createOrdersRouter(deps));
  app.use('/api/storefront-cards', createStorefrontCardsRouter(deps));
  app.use('/api/categories', createCategoriesRouter(deps));

  // POST /api/reset — сброс демо-данных из админки (аналог `npm run seed`).
  app.post('/api/reset', requireAdmin(deps), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const keepPassword = req.query.keepPassword !== 'false';
      await deps.db.reset({ keepPassword });
      res.json({
        ok: true,
        numbers: deps.db.db.numbers.length,
        tariffs: deps.db.db.tariffs.length,
        keepPassword,
      });
    } catch (error) {
      next(error);
    }
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export async function createApp(deps: AppDeps): Promise<BuiltApp> {
  await deps.db.init();
  return { app: buildApp(deps), deps };
}

// переэкспорт, чтобы middleware можно было переиспользовать/тестировать
export { requireAdmin } from './middleware/auth.js';
