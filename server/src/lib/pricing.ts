import type { PhoneNumber, Tariff } from '../types.js';

/** Итоговая цена номера: manualPrice перекрывает базовую цену и скидку. */
export function finalNumberPrice(number: Pick<PhoneNumber, 'basePrice' | 'discountPercent' | 'manualPrice'>): number {
  if (number.manualPrice !== null && number.manualPrice !== undefined) return number.manualPrice;
  return Math.round(number.basePrice * (1 - number.discountPercent / 100));
}

/** Цена единицы товара для заказа: номер — по итоговой цене, тариф — по цене/мес. */
export function unitPriceOf(kind: 'number' | 'tariff', product: PhoneNumber | Tariff): number {
  if (kind === 'number') return finalNumberPrice(product as PhoneNumber);
  return (product as Tariff).price;
}

/** Форматирование номера '+7 925 999-99-99' -> '9259999999'. */
export function normalizeDigits(input: string): string {
  const digitsOnly = input.replace(/\D/g, '');
  if (digitsOnly.length === 11 && (digitsOnly.startsWith('7') || digitsOnly.startsWith('8'))) {
    return digitsOnly.slice(1);
  }
  return digitsOnly;
}

/** '9259999999' -> '+7 925 999-99-99'. */
export function formatNumber(digits: string): string {
  const d = digits.replace(/\D/g, '');
  if (d.length !== 10) return digits;
  return `+7 ${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
}
