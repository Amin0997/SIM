import type { NumberCategory, PhoneNumber } from '@/types';
import { finalNumberPrice, numberDiscountPercent } from '@/lib/utils';

export type NumberSort = 'popular' | 'price-asc' | 'price-desc' | 'discount';

export const NUMBER_SORT_LABELS: Record<NumberSort, string> = {
  popular: 'По популярности',
  'price-asc': 'Сначала дешёвые',
  'price-desc': 'Сначала дорогие',
  discount: 'По размеру скидки',
};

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

/**
 * Условная популярность для сортировки: «красивые» и «зеркальные» номера выше,
 * редкие сочетания цифр и метка «топ» добавляют вес.
 */
export function popularityScore(number: PhoneNumber): number {
  const categoryWeight: Record<NumberCategory, number> = {
    красивые: 40,
    зеркальные: 25,
    простые: 10,
  };

  let repeated = 0;
  const counts = new Map<string, number>();
  for (const digit of number.suffix) {
    counts.set(digit, (counts.get(digit) ?? 0) + 1);
  }
  for (const count of counts.values()) {
    if (count >= 3) repeated += count * 5;
    else if (count === 2) repeated += 3;
  }

  const topBonus = number.tags.some((tag) => tag.toLowerCase().includes('топ')) ? 8 : 0;
  const discountBonus = numberDiscountPercent(number) * 0.2;

  return categoryWeight[number.category] + repeated + topBonus + discountBonus;
}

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
        (a, b) => popularityScore(b) - popularityScore(a) || finalNumberPrice(a) - finalNumberPrice(b),
      );
  }
  return result;
}
