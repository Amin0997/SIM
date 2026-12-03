import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { log } from '../lib/log.js';
import { formatNumber } from '../lib/pricing.js';
import { toPublicNumber } from '../lib/dto.js';
import { uniqueId } from '../lib/ids.js';
import { NUMBER_PATCH_FIELDS, applyNumberDefaults, numberCreateSchema, numberUpdateSchema, numbersQuerySchema, validate, validatePatch } from '../schemas/index.js';
import type { PhoneNumber } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Номера.
 *
 * GET    /api/numbers?active=&category=&q=&sort=   — публично (витрина)
 * GET    /api/numbers/:id                         — публично
 * POST   /api/numbers                             — админ (Bearer)
 * PATCH  /api/numbers/:id                         — админ (Bearer), частичный
 * DELETE /api/numbers/:id                         — админ (Bearer)
 *
 * Поля format/formats в модели нет: номер доступен и как eSIM, и в салоне.
 * Признак popular — бейдж «популярный номер недели» (не сортировка).
 */
export function createNumbersRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const query = validate(numbersQuerySchema, req.query ?? {});
      let items = [...deps.db.db.numbers];

      if (query.active !== undefined) items = items.filter((n) => n.active === query.active);
      if (query.category) items = items.filter((n) => n.category === query.category);

      if (query.q) {
        const needle = query.q.replace(/\D/g, '');
        if (needle === '') {
          // запрос без цифр — совпадения по описанию/тегам не нужны, возвращаем пусто
          items = [];
        } else {
          items = items.filter((n) => n.digits.includes(needle) || n.number.includes(query.q ?? ''));
        }
      }

      items.sort(sortNumbers(query.sort));
      res.json({ items: items.map(toPublicNumber), total: items.length });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const number = findNumber(deps, req.params.id);
      res.json(toPublicNumber(number));
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin(deps), async (req, res, next) => {
    try {
      const parsed = validate(numberCreateSchema, req.body ?? {});
      const input = applyNumberDefaults(parsed);
      assertCategoryExists(deps, input.category);
      const created = await deps.db.mutate((db) => {
        const digits = input.number;
        if (db.numbers.some((n) => n.digits === digits)) {
          throw ApiError.conflict(`Номер ${formatNumber(digits)} уже есть в каталоге`, [
            { path: 'number', message: 'Дубликат номера' },
          ]);
        }
        const existing = new Set(db.numbers.map((n) => n.id));
        const id = input.id
          ? input.id
          : uniqueId(`megafon-${digits.slice(-7)}`, 'megafon', existing);
        if (existing.has(id)) {
          throw ApiError.conflict(`Номер с id ${id} уже существует`, [{ path: 'id', message: 'Дубликат id' }]);
        }
        const number: PhoneNumber = {
          id,
          number: formatNumber(digits),
          digits,
          suffix: digits.slice(-4),
          basePrice: input.basePrice,
          discountPercent: input.discountPercent,
          manualPrice: input.manualPrice,
          category: input.category as PhoneNumber['category'],
          tags: input.tags,
          ...(input.description ? { description: input.description } : {}),
          popular: input.popular,
          active: input.active,
          createdAt: new Date().toISOString(),
        };
        db.numbers.unshift(number);
        return number;
      });
      log('numbers', `создан номер ${created.id} (${created.number})`);
      res.status(201).json(toPublicNumber(created));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const patch = validatePatch(numberUpdateSchema, req.body ?? {}, { allowed: NUMBER_PATCH_FIELDS });
      if (patch.category !== undefined) assertCategoryExists(deps, patch.category);
      const updated = await deps.db.mutate((db) => {
        const index = db.numbers.findIndex((n) => n.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Номер ${req.params.id} не найден`);
        const current = db.numbers[index] as PhoneNumber;

        if (patch.number !== undefined && patch.number !== current.digits) {
          if (db.numbers.some((n) => n.digits === patch.number && n.id !== current.id)) {
            throw ApiError.conflict(`Номер ${formatNumber(patch.number)} уже есть в каталоге`, [
              { path: 'number', message: 'Дубликат номера' },
            ]);
          }
        }
        if (patch.id !== undefined && patch.id !== current.id) {
          if (db.numbers.some((n) => n.id === patch.id)) {
            throw ApiError.conflict(`Номер с id ${patch.id} уже существует`, [{ path: 'id', message: 'Дубликат id' }]);
          }
        }

        // Явная карта «поле есть в теле -> перезаписать»: так PATCH
        // manualPrice: null действительно снимает ручную цену, а непустые
        // числа (0, false, '') не теряются из-за falsy-логики.
        const digits = patch.number ?? current.digits;
        const nextNumber: PhoneNumber = {
          ...current,
          ...(patch.id !== undefined ? { id: patch.id } : {}),
          digits,
          number: patch.number !== undefined ? formatNumber(digits) : current.number,
          suffix: digits.slice(-4),
          basePrice: patch.basePrice !== undefined ? patch.basePrice : current.basePrice,
          discountPercent: patch.discountPercent !== undefined ? patch.discountPercent : current.discountPercent,
          manualPrice: patch.manualPrice !== undefined ? patch.manualPrice : current.manualPrice,
          category: patch.category !== undefined ? (patch.category as PhoneNumber['category']) : current.category,
          tags: patch.tags !== undefined ? patch.tags : current.tags,
          popular: patch.popular !== undefined ? patch.popular : current.popular,
          active: patch.active !== undefined ? patch.active : current.active,
        };
        if (patch.description !== undefined) {
          if (patch.description === '') delete nextNumber.description;
          else nextNumber.description = patch.description;
        }
        db.numbers[index] = nextNumber;
        return nextNumber;
      });
      log('numbers', `обновлён номер ${updated.id}`);
      res.json(toPublicNumber(updated));
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const removed = await deps.db.mutate((db) => {
        const index = db.numbers.findIndex((n) => n.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Номер ${req.params.id} не найден`);
        return db.numbers.splice(index, 1)[0] as PhoneNumber;
      });
      log('numbers', `удалён номер ${removed.id}`);
      res.json({ ok: true, id: removed.id });
    } catch (error) {
      next(error);
    }
  });

  // ВНИМАНИЕ: сюда нельзя ставить router.use(...) без пути — он перехватит все
  // запросы и «подвесит» их. Мутирующие методы защищены requireAdmin поштучно.
  return router;
}

/**
 * Категория номера должна существовать в справочнике: иначе админ увидит
 * понятную ошибку, а не «номер в никуда». Проверка нужна и при создании,
 * и при смене категории (PATCH).
 */
function assertCategoryExists(deps: AppDeps, name: string): void {
  const exists = deps.db.db.categories.some((category) => category.name === name);
  if (!exists) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `Категория «${name}» не найдена. Сначала добавьте её в разделе «Категории».`,
      [{ path: 'category', message: 'Сначала добавьте категорию' }],
    );
  }
}

function findNumber(deps: AppDeps, id: string): PhoneNumber {
  const number = deps.db.db.numbers.find((n) => n.id === id);
  if (!number) throw ApiError.notFound(`Номер ${id} не найден`);
  return number;
}

function sortNumbers(sort: string | undefined) {
  const price = (n: PhoneNumber): number =>
    n.manualPrice ?? Math.round(n.basePrice * (1 - n.discountPercent / 100));
  switch (sort) {
    case 'price-asc':
      return (a: PhoneNumber, b: PhoneNumber) => price(a) - price(b);
    case 'price-desc':
      return (a: PhoneNumber, b: PhoneNumber) => price(b) - price(a);
    case 'newest':
      return (a: PhoneNumber, b: PhoneNumber) => b.createdAt.localeCompare(a.createdAt);
    case 'oldest':
      return (a: PhoneNumber, b: PhoneNumber) => a.createdAt.localeCompare(b.createdAt);
    case 'discount-desc':
      return (a: PhoneNumber, b: PhoneNumber) => b.discountPercent - a.discountPercent;
    default:
      // по умолчанию: от дорогих к дешёвым (витрина сортирует сама)
      return (a: PhoneNumber, b: PhoneNumber) => price(b) - price(a);
  }
}
