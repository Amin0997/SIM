import { createSelector } from '@reduxjs/toolkit';
import type { CartItemKind, PhoneNumber, SimFormat, Tariff } from '@/types';
import type { RootState } from '@/app/store';
import { selectCartItems } from '@/features/cart/cartSlice';
import { selectNumbers } from '@/features/numbers/numbersSlice';
import { selectTariffs } from '@/features/tariffs/tariffsSlice';
import { CATEGORY_LABELS, finalNumberPrice, FORMAT_LABELS } from '@/lib/utils';

export interface CartLine {
  key: string;
  kind: CartItemKind;
  id: string;
  qty: number;
  title: string;
  subtitle: string;
  unitPrice: number;
  total: number;
  format?: SimFormat;
  number?: PhoneNumber;
  tariff?: Tariff;
}

/**
 * Корзина, «разрешённая» в товары каталога.
 * Если товар удалили из каталога, строка отбрасывается.
 */
export const selectCartLines = createSelector(
  [selectCartItems, selectNumbers, selectTariffs],
  (items, numbers, tariffs): CartLine[] => {
    const lines: CartLine[] = [];
    for (const item of items) {
      if (item.kind === 'number') {
        const number = numbers.find((entry) => entry.id === item.id);
        if (!number) continue;
        const unitPrice = finalNumberPrice(number);
        lines.push({
          key: `number:${number.id}`,
          kind: 'number',
          id: number.id,
          qty: 1,
          title: number.number,
          subtitle: `${CATEGORY_LABELS[number.category]} · ${FORMAT_LABELS[number.format]}`,
          unitPrice,
          total: unitPrice,
          format: number.format,
          number,
        });
      } else {
        const tariff = tariffs.find((entry) => entry.id === item.id);
        if (!tariff) continue;
        lines.push({
          key: `tariff:${tariff.id}`,
          kind: 'tariff',
          id: tariff.id,
          qty: item.qty,
          title: tariff.name,
          subtitle: 'Тариф МегаФон',
          unitPrice: tariff.price,
          total: tariff.price * item.qty,
          tariff,
        });
      }
    }
    return lines;
  },
);

export const selectCartTotal = createSelector([selectCartLines], (lines): number =>
  lines.reduce((sum, line) => sum + line.total, 0),
);

export const selectCartTotalItems = createSelector([selectCartLines], (lines): number =>
  lines.reduce((sum, line) => sum + line.qty, 0),
);

export const selectCartLineByKey = (state: RootState, key: string): CartLine | undefined =>
  selectCartLines(state).find((line) => line.key === key);
