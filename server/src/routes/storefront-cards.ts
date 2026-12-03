import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { createId } from '../lib/ids.js';
import { log } from '../lib/log.js';
import { formatNumber } from '../lib/pricing.js';
import { storefrontCardSchema, validate, type StorefrontCardInput } from '../schemas/index.js';
import type { StorefrontCard } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/** Сколько карточек-витрин максимум можно завести. */
const MAX_CARDS = 12;

/**
 * Карточки-витрина на главной (карусель из трёх наложенных карточек).
 *
 * GET    /api/storefront-cards      — публично: список для карусели и админки;
 * POST   /api/storefront-cards      — админ (Bearer): добавить карточку;
 * PUT    /api/storefront-cards/:id  — админ (Bearer): полная замена полей;
 * DELETE /api/storefront-cards/:id  — админ (Bearer): удалить карточку.
 *
 * Это рекламные плашки, а не товары каталога: номер здесь любой, заказ из них
 * не создаётся. Витрина показывает только active-карточки.
 */
export function createStorefrontCardsRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const items = [...deps.db.db.storefrontCards].sort((a, b) => a.sortOrder - b.sortOrder);
      res.json({ items, total: items.length });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin(deps), async (req, res, next) => {
    try {
      const input = validate(storefrontCardSchema, req.body ?? {});
      const created = await deps.db.mutate((db) => {
        if (db.storefrontCards.length >= MAX_CARDS) {
          throw ApiError.badRequest(`Не больше ${MAX_CARDS} карточек`);
        }
        const card = toCard(input, {
          id: createId('card'),
          sortOrder:
            input.sortOrder ?? (Math.max(-1, ...db.storefrontCards.map((item) => item.sortOrder)) + 1),
        });
        db.storefrontCards.push(card);
        return card;
      });
      log('storefront', `добавлена карточка ${created.id} (${created.number})`);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const cardId = String(req.params.id);
      const input = validate(storefrontCardSchema, req.body ?? {});
      const updated = await deps.db.mutate((db) => {
        const index = db.storefrontCards.findIndex((card) => card.id === cardId);
        if (index === -1) throw ApiError.notFound(`Карточка ${cardId} не найдена`);
        const card = toCard(input, {
          id: cardId,
          sortOrder: input.sortOrder ?? (db.storefrontCards[index] as StorefrontCard).sortOrder,
        });
        db.storefrontCards[index] = card;
        return card;
      });
      log('storefront', `обновлена карточка ${updated.id} (${updated.number})`);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const removed = await deps.db.mutate((db) => {
        const index = db.storefrontCards.findIndex((card) => card.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Карточка ${req.params.id} не найдена`);
        return db.storefrontCards.splice(index, 1)[0] as StorefrontCard;
      });
      log('storefront', `удалена карточка ${removed.id}`);
      res.json({ ok: true, id: removed.id });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

/** Валидированный ввод + служебные id/порядок → доменная карточка. */
function toCard(
  input: StorefrontCardInput,
  meta: { id: string; sortOrder: number },
): StorefrontCard {
  return {
    id: meta.id,
    sortOrder: meta.sortOrder,
    number: formatNumber(input.number),
    digits: input.number,
    tariffName: input.tariffName,
    tariffPrice: input.tariffPrice,
    internetGb: input.internetGb,
    internetUnlimited: input.internetUnlimited,
    minutes: input.minutes,
    minutesUnlimited: input.minutesUnlimited,
    sms: input.sms,
    smsUnlimited: input.smsUnlimited,
    socialUnlimited: input.socialUnlimited,
    active: input.active,
    updatedAt: new Date().toISOString(),
  };
}
