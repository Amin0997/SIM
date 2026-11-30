import { apiSlice } from '@/api/apiSlice';
import type { RootState } from '@/app/store';
import type { Order, OrderItem } from '@/types';

/**
 * Заказы: читаются и удаляются только через API (`/api/orders`), кэш держит
 * RTK Query. Клиентских заказов в сторе больше нет — сервер считает цены и
 * суммы и сохраняет их в JSON-базу, поэтому заказ виден в админке с любого
 * устройства и после перезагрузки.
 */

const EMPTY: Order[] = [];

export const selectOrders = (state: RootState): Order[] =>
  apiSlice.endpoints.getOrders.select(undefined)(state).data ?? EMPTY;

export const selectOrderById = (state: RootState, id: string): Order | undefined =>
  selectOrders(state).find((order) => order.id === id);

export const selectOrdersCount = (state: RootState): number => selectOrders(state).length;

export const selectOrdersTotal = (state: RootState): number =>
  selectOrders(state).reduce((sum, order) => sum + order.total, 0);

/** Число позиций в заказе (с учётом количества). */
export function orderItemsCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

/** Короткий номер заказа для бейджей: заказ приходит с сервера как 'MT-1234'. */
export function shortOrderId(id: string): string {
  return id;
}

export type { OrderItem };
