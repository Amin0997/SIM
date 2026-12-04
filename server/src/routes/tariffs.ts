import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { log } from '../lib/log.js';
import { toPublicTariff } from '../lib/dto.js';
import { createId } from '../lib/ids.js';
import { TARIFF_PATCH_FIELDS, applyTariffDefaults, tariffCreateSchema, tariffUpdateSchema, tariffsQuerySchema, validate, validatePatch } from '../schemas/index.js';
import type { Tariff, TariffPackage } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Тарифы.
 *
 * GET    /api/tariffs?active=&popular=&q=&sort=  — публично (витрина)
 * GET    /api/tariffs/:id                       — публично
 * POST   /api/tariffs                           — админ (Bearer)
 * PATCH  /api/tariffs/:id                       — админ (Bearer), частичный
 * DELETE /api/tariffs/:id                       — админ (Bearer)
 *
 * `popular` у тарифа — это бейдж «хит» (boolean), а не сортировка. Массив
 * `formats` удалён: любой тариф подключается и как eSIM, и в салоне.
 */
export function createTariffsRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const query = validate(tariffsQuerySchema, req.query ?? {});
      let items = [...deps.db.db.tariffs];

      if (query.active !== undefined) items = items.filter((t) => t.active === query.active);
      if (query.popular !== undefined) items = items.filter((t) => t.popular === query.popular);
      if (query.q) {
        const needle = query.q.toLowerCase();
        items = items.filter(
          (t) => t.name.toLowerCase().includes(needle) || t.description.toLowerCase().includes(needle),
        );
      }
      items.sort(sortTariffs(query.sort));
      res.json({ items: items.map(toPublicTariff), total: items.length });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const tariff = deps.db.db.tariffs.find((t) => t.id === req.params.id);
      if (!tariff) throw ApiError.notFound(`Тариф ${req.params.id} не найден`);
      res.json(toPublicTariff(tariff));
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin(deps), async (req, res, next) => {
    try {
      const parsed = validate(tariffCreateSchema, req.body ?? {});
      const input = applyTariffDefaults(parsed);
      const created = await deps.db.mutate((db) => {
        const id = input.id ?? createId('tariff', 4);
        if (db.tariffs.some((t) => t.id === id)) {
          throw ApiError.conflict(`Тариф с id ${id} уже существует`, [{ path: 'id', message: 'Дубликат id' }]);
        }
        const tariff: Tariff = {
          id,
          name: input.name,
          price: input.price,
          oldPrice: input.oldPrice,
          description: input.description,
          packages: normalizePackages(input.packages, id),
          categories: input.categories,
          popular: input.popular,
          active: input.active,
          createdAt: new Date().toISOString(),
        };
        db.tariffs.unshift(tariff);
        return tariff;
      });
      log('tariffs', `создан тариф ${created.id} (${created.name})`);
      res.status(201).json(toPublicTariff(created));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const patch = validatePatch(tariffUpdateSchema, req.body ?? {}, { allowed: TARIFF_PATCH_FIELDS });
      const updated = await deps.db.mutate((db) => {
        const index = db.tariffs.findIndex((t) => t.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Тариф ${req.params.id} не найден`);
        const current = db.tariffs[index] as Tariff;

        if (patch.id !== undefined && patch.id !== current.id && db.tariffs.some((t) => t.id === patch.id)) {
          throw ApiError.conflict(`Тариф с id ${patch.id} уже существует`, [{ path: 'id', message: 'Дубликат id' }]);
        }
        if (patch.packages !== undefined && patch.packages.length === 0) {
          throw ApiError.badRequest('У тарифа должен быть хотя бы один пакет', [
            { path: 'packages', message: 'Минимум один пакет' },
          ]);
        }

        const nextTariff: Tariff = {
          ...current,
          ...(patch.id !== undefined ? { id: patch.id } : {}),
          name: patch.name !== undefined ? patch.name : current.name,
          price: patch.price !== undefined ? patch.price : current.price,
          oldPrice: patch.oldPrice !== undefined ? patch.oldPrice : current.oldPrice,
          description: patch.description !== undefined ? patch.description : current.description,
          packages: patch.packages !== undefined ? normalizePackages(patch.packages, patch.id ?? current.id) : current.packages,
          categories: patch.categories !== undefined ? [...new Set(patch.categories)] : current.categories,
          popular: patch.popular !== undefined ? patch.popular : current.popular,
          active: patch.active !== undefined ? patch.active : current.active,
        };
        db.tariffs[index] = nextTariff;
        return nextTariff;
      });
      log('tariffs', `обновлён тариф ${updated.id}`);
      res.json(toPublicTariff(updated));
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const removed = await deps.db.mutate((db) => {
        const index = db.tariffs.findIndex((t) => t.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Тариф ${req.params.id} не найден`);
        return db.tariffs.splice(index, 1)[0] as Tariff;
      });
      log('tariffs', `удалён тариф ${removed.id}`);
      res.json({ ok: true, id: removed.id });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

type PackageInput = {
  id?: string;
  title: string;
  internetGb: number | 'Безлимит';
  minutes: number | 'Безлимит';
  sms?: number | 'Безлимит';
  socialUnlimited?: boolean;
  priceAddon?: number;
};

/**
 * Приводит пакеты к доменному виду. socialUnlimited по умолчанию — false,
 * sms — 0 (старый клиент/старый пакет не становится безлимитным случайно).
 */
function normalizePackages(packages: PackageInput[], tariffId: string): TariffPackage[] {
  return packages.map((pkg, index) => ({
    id: pkg.id ?? `${tariffId}-pkg${index + 1}`,
    title: pkg.title,
    internetGb: pkg.internetGb,
    minutes: pkg.minutes,
    sms: pkg.sms ?? 0,
    socialUnlimited: pkg.socialUnlimited ?? false,
    ...(pkg.priceAddon !== undefined ? { priceAddon: pkg.priceAddon } : {}),
  }));
}

function sortTariffs(sort: string | undefined) {
  switch (sort) {
    case 'cheap':
      return (a: Tariff, b: Tariff) => a.price - b.price;
    case 'expensive':
      return (a: Tariff, b: Tariff) => b.price - a.price;
    case 'newest':
      return (a: Tariff, b: Tariff) => b.createdAt.localeCompare(a.createdAt);
    case 'oldest':
      return (a: Tariff, b: Tariff) => a.createdAt.localeCompare(b.createdAt);
    default:
      // Без сортировки: «хиты» (popular) первыми, внутри — по цене возрастанию.
      // Это НЕ сортировка «по популярности» витрины, а стабильный порядок хитов.
      return (a: Tariff, b: Tariff) => Number(b.popular) - Number(a.popular) || a.price - b.price;
  }
}
