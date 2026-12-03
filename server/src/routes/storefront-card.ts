import { Router } from 'express';
import { log } from '../lib/log.js';
import { formatNumber } from '../lib/pricing.js';
import { storefrontCardSchema, validate } from '../schemas/index.js';
import type { StorefrontCard } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Карточка-витрина на главной (герой справа).
 *
 * GET /api/storefront-card  — публично: заполненная карточка (или заглушка из сидов);
 * PUT /api/storefront-card  — админ (Bearer): полная замена полей карточки.
 *
 * Это рекламная плашка, а не товар каталога: номер здесь любой, заказ из неё
 * не создаётся. Витрина показывает карточку, только если active === true.
 */
export function createStorefrontRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      res.json(deps.db.db.storefrontCard);
    } catch (error) {
      next(error);
    }
  });

  router.put('/', requireAdmin(deps), async (req, res, next) => {
    try {
      const input = validate(storefrontCardSchema, req.body ?? {});
      const updated = await deps.db.mutate((db) => {
        const card: StorefrontCard = {
          number: formatNumber(input.number),
          digits: input.number,
          tariffName: input.tariffName,
          tariffPrice: input.tariffPrice,
          internetGb: input.internetGb,
          internetUnlimited: input.internetUnlimited,
          minutes: input.minutes,
          minutesUnlimited: input.minutesUnlimited,
          socialUnlimited: input.socialUnlimited,
          active: input.active,
          updatedAt: new Date().toISOString(),
        };
        db.storefrontCard = card;
        return card;
      });
      log('storefront', `карточка витрины обновлена (${updated.number}, active=${updated.active})`);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
