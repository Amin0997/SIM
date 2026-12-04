import {
  TARIFF_CATEGORIES,
  TARIFF_CATEGORY_LABELS,
  type Tariff,
  type TariffCategory,
  type TariffPackage,
  type Unlimited,
} from '@/types';

export type TariffUse = TariffCategory;
export type TariffSort = 'price-asc' | 'price-desc' | 'newest';

export const TARIFF_SORT_LABELS: Record<TariffSort, string> = {
  'price-asc': 'По цене ↑',
  'price-desc': 'По цене ↓',
  newest: 'Сначала новые',
};

/** Порядок опций в селекте. Сортировки «по популярности» нет. */
export const TARIFF_SORT_OPTIONS: readonly TariffSort[] = ['price-asc', 'price-desc', 'newest'];

export const DEFAULT_TARIFF_SORT: TariffSort = 'newest';

export const TARIFF_USE_FILTERS: readonly { value: TariffUse | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  ...TARIFF_CATEGORIES.map((value) => ({ value, label: TARIFF_CATEGORY_LABELS[value] })),
];

export function getMainPackage(tariff: Tariff): TariffPackage | undefined {
  return tariff.packages[0];
}

export function tariffInternet(tariff: Tariff): number | Unlimited | null {
  return getMainPackage(tariff)?.internetGb ?? null;
}

export function tariffMinutes(tariff: Tariff): number | Unlimited | null {
  return getMainPackage(tariff)?.minutes ?? null;
}

export function tariffSms(tariff: Tariff): number | Unlimited | null {
  return getMainPackage(tariff)?.sms ?? null;
}

export function tariffHasSocial(tariff: Tariff): boolean {
  return tariff.packages.some((pack) => pack.socialUnlimited);
}

export function formatGb(value: number | Unlimited | null): string {
  if (value === null) return '—';
  return value === 'Безлимит' ? 'Безлимит' : `${value} ГБ`;
}

export function formatMinutes(value: number | Unlimited | null): string {
  if (value === null) return '—';
  return value === 'Безлимит' ? 'Безлимит' : `${value} мин`;
}

/** СМС: «Безлимит» или число. Для плиток на карточке используйте smsShort. */
export function formatSms(value: number | Unlimited | null): string {
  if (value === null) return '—';
  return value === 'Безлимит' ? 'Безлимит' : `${value} СМС`;
}

/** Короткое значение для плитки: «∞» или число. */
export function smsShort(value: number | Unlimited | null): string {
  if (value === null) return '—';
  return value === 'Безлимит' ? '∞' : String(value);
}

/** Дополнительные пакеты тарифа (всё, кроме основного). */
export function extraPackages(tariff: Tariff): TariffPackage[] {
  return tariff.packages.slice(1);
}

/** Категории тарифа из админки — используются в фильтрах витрины и квизе. */
export function tariffUses(tariff: Tariff): TariffUse[] {
  return Array.isArray(tariff.categories) ? tariff.categories : [];
}

export function sortTariffs(items: Tariff[], sort: TariffSort): Tariff[] {
  const result = [...items];
  switch (sort) {
    case 'price-asc':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      result.sort((a, b) => b.price - a.price);
      break;
    default:
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.price - b.price);
  }
  return result;
}

export type QuizGb = 'low' | 'mid' | 'high' | 'any';
export type QuizMinutes = 'low' | 'mid' | 'high' | 'any';

export interface QuizAnswers {
  purpose: TariffUse;
  gb: QuizGb;
  minutes: QuizMinutes;
}

const GB_TARGETS: Record<QuizGb, number | null> = {
  low: 10,
  mid: 30,
  high: 60,
  any: null,
};

const MINUTES_TARGETS: Record<QuizMinutes, number | null> = {
  low: 300,
  mid: 600,
  high: 1000,
  any: null,
};

function closeness(value: number | Unlimited | null, target: number, step: number): number {
  if (value === null) return 0;
  if (value === 'Безлимит') return 11;
  return Math.max(0, 11 - Math.abs(value - target) / step);
}

/**
 * Простая и прозрачная рекомендация: считаем близость пакетов к ответам квиза,
 * добавляем бонусы за соцсети, подходящее устройство и популярность.
 */
export function recommendTariff(tariffs: Tariff[], answers: QuizAnswers): Tariff | null {
  if (tariffs.length === 0) return null;

  const gbTarget = GB_TARGETS[answers.gb];
  const minutesTarget = MINUTES_TARGETS[answers.minutes];

  const scored = tariffs.map((tariff) => {
    const gb = tariffInternet(tariff);
    const minutes = tariffMinutes(tariff);
    const uses = tariffUses(tariff);
    let score = 0;

    if (answers.purpose === 'calls') {
      if (minutesTarget !== null) score += closeness(minutes, minutesTarget, 120) * 2;
      if (gbTarget !== null) score += closeness(gb, gbTarget, 10);
      if (uses.includes('calls')) score += 3;
    } else if (answers.purpose === 'internet') {
      if (gbTarget !== null) score += closeness(gb, gbTarget, 12) * 2;
      if (minutesTarget !== null) score += closeness(minutes, minutesTarget, 250);
      if (tariffHasSocial(tariff)) score += 1.5;
      if (uses.includes('internet')) score += 3;
    } else {
      if (gbTarget !== null) score += closeness(gb, gbTarget, 12) * 1.5;
      if (minutesTarget !== null) score += closeness(minutes, minutesTarget, 300) * 0.4;
      if (uses.includes('devices')) score += 6;
    }

    score -= tariff.price / 900;
    if (tariff.popular) score += 1.2;

    return { tariff, score };
  });

  scored.sort((a, b) => b.score - a.score || a.tariff.price - b.tariff.price);
  return scored[0]?.tariff ?? null;
}
