import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { log } from '../lib/log.js';
import { toPublicOrder } from '../lib/dto.js';
import { ORDER_PREFIX, createId } from '../lib/ids.js';
import { finalNumberPrice } from '../lib/pricing.js';
import { orderCreateSchema, ordersQuerySchema, validate } from '../schemas/index.js';
import type { Order, OrderItem, PhoneNumber, Tariff } from '../types.js';
import { DEFAULT_PREFERRED_CONTACT } from '../types.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Заказы.
 *
 * POST   /api/orders               — публично (витрина). Цены/итог считает СЕРВЕР.
 * GET    /api/orders?status=new|completed|all&q=&limit= — админ (Bearer)
 * GET    /api/orders/:id           — админ (Bearer)
 * PATCH  /api/orders/:id/complete  — админ (Bearer): new -> completed (+completedAt)
 * DELETE /api/orders/:id           — админ (Bearer)
 *
 * Результат создания: 201 { id: 'MT-...', createdAt, status: 'new', completedAt: null,
 * items[], total, customer }.
 * Ошибки: 400 (валидация), 404 (товара/заказа нет), 409 (товар снят с продажи или
 * заказ уже завершён).
 */
export function createOrdersRouter(deps: AppDeps): Router {
  const router = Router();
  const guard = requireAdmin(deps);

  router.post('/', async (req, res, next) => {
    try {
      const input = validate(orderCreateSchema, req.body ?? {});

      const order = await deps.db.mutate((db) => {
        // Сначала валидируем ВСЕ позиции (без изменения базы), и только потом
        // создаём заказ — мутация не должна бросать после частичного изменения.
        const items: OrderItem[] = input.items.map((item) => {
          if (item.kind === 'number') {
            const number = db.numbers.find((n) => n.id === item.id);
            if (!number) throw ApiError.notFound(`Номер ${item.id} не найден`);
            if (!number.active) {
              throw ApiError.conflict(`Номер ${item.id} снят с продажи — уберите его из корзины`);
            }
            if (item.qty > 1) {
              throw ApiError.badRequest('Один номер можно купить только в одном экземпляре', [
                { path: 'items', message: `${item.id}: qty для номера должен быть 1` },
              ]);
            }
            const unitPrice = finalNumberPrice(number);
            return {
              kind: 'number' as const,
              id: number.id,
              qty: item.qty,
              title: number.number,
              unitPrice,
              lineTotal: unitPrice * item.qty,
            };
          }
          const tariff = db.tariffs.find((t) => t.id === item.id);
          if (!tariff) throw ApiError.notFound(`Тариф ${item.id} не найден`);
          if (!tariff.active) throw ApiError.conflict(`Тариф ${item.id} снят с продажи — уберите его из корзины`);
          return {
            kind: 'tariff' as const,
            id: tariff.id,
            qty: item.qty,
            title: tariff.name,
            unitPrice: tariff.price,
            lineTotal: tariff.price * item.qty,
          };
        });

        const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
        const createdAt = new Date().toISOString();
        const order: Order = {
          id: `${ORDER_PREFIX}-${createOrderSuffix(db.orders)}`,
          createdAt,
          items,
          total,
          customer: {
            name: input.customer.name,
            phone: input.customer.phone,
            email: input.customer.email,
            delivery: input.customer.delivery as Order['customer']['delivery'],
            city: input.customer.city,
            // Дефолт применяется при создании, а не в zod-схеме (см. schemas).
            preferredContact:
              (input.customer.preferredContact as Order['customer']['preferredContact'] | undefined) ??
              DEFAULT_PREFERRED_CONTACT,
          },
          status: 'new',
          completedAt: null,
        };
        db.orders.unshift(order);
        db.settings.stats.orders += 1;
        return order;
      });

      log('orders', `создан заказ ${order.id} на ${order.total} ₽ (${order.customer.name})`);
      res.status(201).json(toPublicOrder(order));
    } catch (error) {
      next(error);
    }
  });

  router.get('/', guard, (req, res, next) => {
    try {
      const query = validate(ordersQuerySchema, req.query ?? {});
      const q = (query.q ?? '').toLowerCase();
      let items = [...deps.db.db.orders];
      if (query.status === 'new' || query.status === 'completed') {
        items = items.filter((order) => (order.status ?? 'new') === query.status);
      }
      if (q) {
        items = items.filter(
          (order) =>
            order.id.toLowerCase().includes(q) ||
            order.customer.name.toLowerCase().includes(q) ||
            order.customer.phone.includes(q) ||
            order.customer.email.toLowerCase().includes(q),
        );
      }
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const total = items.length;
      if (query.limit !== undefined) items = items.slice(0, query.limit);
      const ordersNew = deps.db.db.orders.filter((order) => (order.status ?? 'new') === 'new').length;
      res.json({
        items: items.map(toPublicOrder),
        total,
        totalSum: deps.db.db.orders.reduce((sum, order) => sum + order.total, 0),
        counts: {
          new: ordersNew,
          completed: deps.db.db.orders.length - ordersNew,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * Завершение заказа: `new` -> `completed` + `completedAt`.
   * Повторное завершение — 409 (заказ уже в истории).
   */
  router.patch('/:id/complete', guard, async (req, res, next) => {
    try {
      const completed = await deps.db.mutate((db) => {
        const order = db.orders.find((item) => item.id === req.params.id);
        if (!order) throw ApiError.notFound(`Заказ ${req.params.id} не найден`);
        if (order.status === 'completed') {
          throw ApiError.conflict(`Заказ ${order.id} уже завершён`, [
            { path: 'status', message: 'Заказ уже находится в истории' },
          ]);
        }
        order.status = 'completed';
        order.completedAt = new Date().toISOString();
        return order;
      });
      log('orders', `заказ ${completed.id} завершён и перенесён в историю`);
      res.json(toPublicOrder(completed));
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', guard, (req, res, next) => {
    try {
      const order = deps.db.db.orders.find((o) => o.id === req.params.id);
      if (!order) throw ApiError.notFound(`Заказ ${req.params.id} не найден`);
      res.json(toPublicOrder(order));
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', guard, async (req, res, next) => {
    try {
      const removed = await deps.db.mutate((db) => {
        const index = db.orders.findIndex((o) => o.id === req.params.id);
        if (index === -1) throw ApiError.notFound(`Заказ ${req.params.id} не найден`);
        return db.orders.splice(index, 1)[0] as Order;
      });
      log('orders', `удалён заказ ${removed.id}`);
      res.json({ ok: true, id: removed.id });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

/** Суффикс номера заказа: 4 символа A-Z0-9, уникальный среди существующих. */
function createOrderSuffix(orders: readonly Order[]): string {
  const used = new Set(orders.map((o) => o.id.replace(`${ORDER_PREFIX}-`, '')));
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 4; i += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    if (!used.has(suffix)) return suffix;
  }
  return createId('x', 4).slice(2).toUpperCase();
}

export type { PhoneNumber, Tariff };
