import { Check, Percent } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  clamp,
  digitsFromPhone,
  formatPhoneDigits,
  formatPrice,
} from '@/lib/utils';
import type { NumberFormValues } from '@/features/admin/schemas';

interface NumberPreviewCardProps {
  values: NumberFormValues;
  /** Заголовок превью. */
  title?: string;
}

/** Живое превью карточки номера — как на витрине. */
export function NumberPreviewCard({ values, title = 'Как на витрине' }: NumberPreviewCardProps) {
  const digits = digitsFromPhone(values.number);
  const displayNumber = digits.length === 10 ? formatPhoneDigits(digits) : values.number || '+7 999 777-77-77';
  const basePrice = Number.isFinite(values.basePrice) ? Math.max(0, Math.round(values.basePrice)) : 0;
  const manual = values.manualPrice.trim();
  const hasManual = /^\d+$/.test(manual);
  const manualPrice = hasManual ? Number(manual) : null;
  const discount = clamp(Math.round(values.discountPercent), 0, 90);
  const finalPrice = hasManual
    ? Math.max(0, manualPrice ?? 0)
    : Math.max(0, Math.round(basePrice * (1 - discount / 100)));
  const discountBadge = hasManual
    ? basePrice > 0
      ? clamp(Math.round((1 - finalPrice / basePrice) * 100), 0, 90)
      : 0
    : discount;
  const tags = values.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 5);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-brand-50/60 px-4 py-2.5">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-800">{title}</p>
        <Badge variant={values.active ? 'secondary' : 'muted'}>
          {values.active ? 'Активен' : 'Скрыт'}
        </Badge>
      </div>
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{CATEGORY_LABELS[values.category]}</Badge>
          <Badge variant="outline">{FORMAT_LABELS[values.format]}</Badge>
          {discountBadge > 0 ? (
            <Badge variant="discount">
              <Percent className="size-3" aria-hidden />−{discountBadge}%
            </Badge>
          ) : null}
        </div>

        <p className="mt-3 text-xl font-extrabold tracking-tight text-ink tabular-nums">
          {displayNumber}
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          {digits.length === 10 ? `Суффикс ${digits.slice(-4)}` : 'Введите 10 цифр номера'}
        </p>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
            {formatPrice(finalPrice)}
          </span>
          {discountBadge > 0 || (hasManual && manualPrice !== basePrice) ? (
            <span className="text-sm font-medium text-ink-muted line-through tabular-nums">
              {formatPrice(basePrice)}
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">
          {hasManual
            ? 'Ручная цена перекрывает скидку в процентах.'
            : discount > 0
              ? `Скидка ${discount}% от базовой цены.`
              : 'Отображается базовая цена без скидки.'}
        </p>

        {tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-pill bg-canvas px-2.5 py-1 text-xs font-medium text-ink-soft"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        {values.description.trim() ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
            {values.description.trim()}
          </p>
        ) : null}

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs font-medium text-brand-800">
          <Check className="size-4 shrink-0" aria-hidden />
          {values.active
            ? 'Номер виден в каталоге витрины сразу после сохранения.'
            : 'Номер сохранён, но скрыт из каталога витрины.'}
        </div>
      </div>
    </Card>
  );
}
