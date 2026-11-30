import type { Order, PhoneNumber, Tariff } from '@/types';
import { finalNumberPrice } from '@/lib/utils';

export interface OrderLine {
  /** Уникальный ключ строки (kind + id). */
  key: string;
  kind: 'number' | 'tariff';
  title: string;
  subtitle: string;
  qty: number;
  /** Цена за единицу на текущий момент (снимка цен в заказе нет). */
  unitPrice: number;
  lineTotal: number;
  /** Позиция удалена из каталога после оформления заказа. */
  missing: boolean;
}

/** Разворачивает состав заказа в читаемые строки по текущему каталогу. */
export function resolveOrderLines(
  order: Order,
  numbers: PhoneNumber[],
  tariffs: Tariff[],
): OrderLine[] {
  return order.items.map((item) => {
    if (item.kind === 'number') {
      const numberDoc = numbers.find((entry) => entry.id === item.id);
      const unitPrice = numberDoc ? finalNumberPrice(numberDoc) : 0;
      return {
        key: `number-${item.id}`,
        kind: 'number' as const,
        title: numberDoc ? numberDoc.number : 'Номер удалён',
        subtitle: numberDoc ? `Номер · ${numberDoc.format}` : 'Позиция недоступна',
        qty: item.qty,
        unitPrice,
        lineTotal: unitPrice * item.qty,
        missing: !numberDoc,
      };
    }
    const tariff = tariffs.find((entry) => entry.id === item.id);
    const unitPrice = tariff?.price ?? 0;
    return {
      key: `tariff-${item.id}`,
      kind: 'tariff' as const,
      title: tariff ? tariff.name : 'Тариф удалён',
      subtitle: tariff ? 'Тариф' : 'Позиция недоступна',
      qty: item.qty,
      unitPrice,
      lineTotal: unitPrice * item.qty,
      missing: !tariff,
    };
  });
}
