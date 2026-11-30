import type { NumberCategory, PhoneNumber } from '@/types';
import { finalNumberPrice, numberDiscountPercent } from '@/lib/utils';

/**
 * Сортировки номеров на витрине. Сортировки «по популярности» нет — только
 * цена (в обе стороны), размер скидки и новизна.
 */
export type NumberSort = 'price-asc' | 'price-desc' | 'discount' | 'newest';

export const NUMBER_SORT_LABELS: Record<NumberSort, string> = {
  'price-asc': 'По цене ↑',
  'price-desc': 'По цене ↓',
  discount: 'По размеру скидки',
  newest: 'Сначала новые',
};

export const NUMBER_SORT_OPTIONS: readonly NumberSort[] = [
  'price-asc',
  'price-desc',
  'discount',
  'newest',
];

export const DEFAULT_NUMBER_SORT: NumberSort = 'newest';

export const NUMBER_CATEGORY_FILTERS: readonly { value: NumberCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'красивые', label: 'Красивые' },
  { value: 'зеркальные', label: 'Зеркальные' },
  { value: 'простые', label: 'Простые' },
];

/** Оставляем только цифры, максимум 6 — этого достаточно для любого поиска. */
export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}

/** Номер содержит введённые цифры в любом месте. */
export function numberMatchesQuery(number: PhoneNumber, query: string): boolean {
  const digits = normalizeDigits(query);
  return digits.length === 0 || number.digits.includes(digits);
}

/** Номер заканчивается на введённые цифры (OTP-поле «последние 4 цифры»). */
export function numberMatchesSuffix(number: PhoneNumber, suffix: string): boolean {
  const digits = normalizeDigits(suffix);
  return digits.length === 0 || number.suffix.endsWith(digits);
}

/** Старая цена для зачёркивания, если есть скидка. */
export function numberOldPrice(number: PhoneNumber): number | null {
  return numberDiscountPercent(number) > 0 ? number.basePrice : null;
}

/** Сортировка номеров по выбранному режиму. */
export function sortNumbers(items: PhoneNumber[], sort: NumberSort): PhoneNumber[] {
  const result = [...items];
  switch (sort) {
    case 'price-asc':
      result.sort((a, b) => finalNumberPrice(a) - finalNumberPrice(b));
      break;
    case 'price-desc':
      result.sort((a, b) => finalNumberPrice(b) - finalNumberPrice(a));
      break;
    case 'discount':
      result.sort(
        (a, b) =>
          numberDiscountPercent(b) - numberDiscountPercent(a) ||
          finalNumberPrice(a) - finalNumberPrice(b),
      );
      break;
    default:
      result.sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt) || a.number.localeCompare(b.number),
      );
  }
  return result;
}
