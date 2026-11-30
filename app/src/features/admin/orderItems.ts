import type { Order, OrderItem } from '@/types';
import { formatPrice } from '@/lib/utils';

export interface OrderLine {
  /** Уникальный ключ строки (kind + id). */
  key: string;
  kind: OrderItem['kind'];
  title: string;
  subtitle: string;
  qty: number;
  /** Цена за единицу, зафиксированная сервером на момент оформления. */
  unitPrice: number;
  lineTotal: number;
}

/**
 * Разворачивает состав заказа в строки. Заказ хранит снимок названий и цен
 * (их считает сервер), поэтому удалённый из каталога товар не теряется и сумма
 * всегда совпадает с итогом заказа.
 */
export function resolveOrderLines(order: Order): OrderLine[] {
  return order.items.map((item) => ({
    key: `${item.kind}-${item.id}`,
    kind: item.kind,
    title: item.title,
    subtitle: item.kind === 'number' ? 'Номер · разово' : `Тариф · ${formatPrice(item.unitPrice)}/мес`,
    qty: item.qty,
    unitPrice: item.unitPrice,
    lineTotal: item.lineTotal,
  }));
}

/** Сколько штук в заказе. */
export function orderPositionsCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}
