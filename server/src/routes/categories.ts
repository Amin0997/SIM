import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { log } from '../lib/log.js';
import { uniqueId } from '../lib/ids.js';
import { categoryCreateSchema, validate } from '../schemas/index.js';
import type { Category } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Справочник категорий номеров.
 *
 * GET    /api/categories      — публично: список категорий для витрины и форм;
 * POST   /api/categories      — админ (Bearer): добавить категорию;
 * DELETE /api/categories/:id  — админ (Bearer): удалить, если в ней нет номеров.
 *
 * Категория — это название (оно хранится в numbers.category), поэтому
 * дубликаты проверяем без учёта регистра, а удаление блокируем, пока в
 * категории есть номера: иначе номера остались бы «в никуда».
 */
export function createCategoriesRouter(deps: AppDeps): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const items = [...deps.db.db.categories].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      res.json({ items, total: items.length });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin(deps), async (req, res, next) => {
    try {
      const input = validate(categoryCreateSchema, req.body ?? {});
      const created = await deps.db.mutate((db) => {
        const duplicate = db.categories.find(
          (category) => category.name.toLowerCase() === input.name.toLowerCase(),
        );
        if (duplicate) {
          throw ApiError.conflict(`Категория «${duplicate.name}» уже существует`, [
            { path: 'name', message: 'Такая категория уже есть' },
          ]);
        }
        const category: Category = {
          id: uniqueId(input.name, 'cat', new Set(db.categories.map((item) => item.id))),
          name: input.name,
          createdAt: new Date().toISOString(),
        };
        db.categories.push(category);
        return category;
      });
      log('categories', `добавлена категория «${created.name}» (${created.id})`);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin(deps), async (req, res, next) => {
    try {
      const removed = await deps.db.mutate((db) => {
        const index = db.categories.findIndex((category) => category.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Категория ${req.params.id} не найдена`);
        const category = db.categories[index] as Category;
        const used = db.numbers.filter((number) => number.category === category.name).length;
        if (used > 0) {
          throw ApiError.conflict(
            `Нельзя удалить категорию «${category.name}»: в ней ${used} ${
              used === 1 ? 'номер' : 'номеров'
            }. Сначала перенесите или удалите номера.`,
            [{ path: 'category', message: 'В категории есть номера' }],
          );
        }
        db.categories.splice(index, 1);
        return category;
      });
      log('categories', `удалена категория «${removed.name}»`);
      res.json({ ok: true, id: removed.id });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
