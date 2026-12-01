import { createSelector } from '@reduxjs/toolkit';
import type { CartItem, CartItemKind, PhoneNumber, Tariff } from '@/types';
import type { RootState } from '@/app/store';
import { selectCartItems } from '@/features/cart/cartSlice';
import { CATEGORY_LABELS, finalNumberPrice } from '@/lib/utils';

export interface CartLine {
  key: string;
  kind: CartItemKind;
  id: string;
  qty: number;
  title: string;
  subtitle: string;
  unitPrice: number;
  total: number;
  number?: PhoneNumber;
  tariff?: Tariff;
  /**
   * Товар из корзины не найден в каталоге: его удалили с сервера. Строку показываем,
   * чтобы корзина не «терялась», но подписываем честно — оформить её сервер не даст.
   */
  unavailable?: boolean;
}

/**
 * Корзина, «разрешённая» в товары каталога.
 *
 * Каталог живёт в кэше RTK Query, поэтому каталог передаётся сюда явным аргументом:
 * его берут готовые хуки `useCartLines()` / `useCart()` из `@/api/hooks`
 * (витрина, корзина, оформление). Так корзина не зависит от того, какой именно
 * запрос успел загрузиться, и не требует «подписки» на кэш через селекторы слайсов.
 */
export function buildCartLines(
  items: readonly CartItem[],
  numbers: readonly PhoneNumber[],
  tariffs: readonly Tariff[],
): CartLine[] {
  const lines: CartLine[] = [];
  for (const item of items) {
    if (item.kind === 'number') {
      const number = numbers.find((entry) => entry.id === item.id);
      if (!number) {
        lines.push({
          key: `number:${item.id}`,
          kind: 'number',
          id: item.id,
          qty: 1,
          title: 'Номер недоступен',
          subtitle: 'Номер больше не продаётся — уберите его из корзины',
          unitPrice: 0,
          total: 0,
          unavailable: true,
        });
        continue;
      }
      const unitPrice = finalNumberPrice(number);
      lines.push({
        key: `number:${number.id}`,
        kind: 'number',
        id: number.id,
        qty: 1,
        title: number.number,
        subtitle: `${CATEGORY_LABELS[number.category]} · номер МегаФона`,
        unitPrice,
        total: unitPrice,
        number,
      });
    } else {
      const tariff = tariffs.find((entry) => entry.id === item.id);
      if (!tariff) {
        lines.push({
          key: `tariff:${item.id}`,
          kind: 'tariff',
          id: item.id,
          qty: item.qty,
          title: 'Тариф недоступен',
          subtitle: 'Тариф больше не продаётся — уберите его из корзины',
          unitPrice: 0,
          total: 0,
          unavailable: true,
        });
        continue;
      }
      lines.push({
        key: `tariff:${tariff.id}`,
        kind: 'tariff',
        id: tariff.id,
        qty: item.qty,
        title: tariff.name,
        subtitle: 'Тариф MegaTonSim',
        unitPrice: tariff.price,
        total: tariff.price * item.qty,
        tariff,
      });
    }
  }
  return lines;
}

/** Сумма по строкам корзины. */
export function cartLinesTotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.total, 0);
}

/** Количество товаров (с учётом qty тарифов). */
export function cartLinesCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/**
 * Селектор без аргументов: каталог берётся из кэша RTK Query. Нужен только тем,
 * кто не может использовать хуки; экраны витрины используют `useCartLines()`.
 */
export const selectCartLines = createSelector([selectCartItems], (items): CartLine[] =>
  buildCartLines(items, [], []),
);

export const selectCartTotal = (state: RootState): number => cartLinesTotal(selectCartLines(state));

export const selectCartTotalItems = (state: RootState): number => cartLinesCount(selectCartLines(state));

export const selectCartLineByKey = (state: RootState, key: string): CartLine | undefined =>
  selectCartLines(state).find((line) => line.key === key);
