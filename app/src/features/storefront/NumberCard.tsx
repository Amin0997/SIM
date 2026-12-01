import { Check, Flame, Info, Plus } from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { Button } from '@/components/ui/button';
import { DigitsHighlight } from '@/components/site/DigitsHighlight';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { CATEGORY_LABELS, finalNumberPrice, formatPrice, numberDiscountPercent } from '@/lib/utils';
import { numberOldPrice } from '@/features/storefront/number-utils';
import { cn } from '@/lib/utils';

interface NumberCardProps {
  number: PhoneNumber;
  actions?: 'full' | 'compact';
  onDetails?: (number: PhoneNumber) => void;
  /** Цифры из поиска: подсвечиваются в номере, иначе подсвечиваем последние 4 цифры. */
  highlightQuery?: string;
  className?: string;
}

/**
 * Карточка номера старого сайта (`number-card` / `num-card`):
 * категория-пилюля, «Хит» при наличии метки «топ», крупный номер с подсветкой,
 * теги muted, пунктирный разделитель, цена + зачёркнутая, pill-скидка и
 * объёмная кнопка «В корзину».
 */
export function NumberCard({
  number,
  actions = 'full',
  onDetails,
  highlightQuery = '',
  className,
}: NumberCardProps) {
  const cart = useCart();
  const inCart = useAppSelector((state) =>
    state.cart.items.some((item) => item.kind === 'number' && item.id === number.id),
  );

  const price = finalNumberPrice(number);
  const discount = numberDiscountPercent(number);
  const oldPrice = numberOldPrice(number);
  const highlightedQuery = highlightQuery.replace(/\D/g, '');
  const isHit = number.tags.some((tag) => /топ|хит/i.test(tag));

  return (
    <div
      role="article"
      className={cn(
        'group card-lift relative flex h-full flex-col gap-2 rounded-[18px] border-2 border-line bg-surface px-4 pb-3 pt-3.5',
        'hover:border-accent hover:shadow-lift',
        inCart && 'border-accent bg-[linear-gradient(160deg,#FFFFFF_20%,var(--color-accent-tint))]',
        className,
      )}
    >
      <div className="flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded-pill bg-accent-tint px-2 py-[3px] text-[12px] font-extrabold tracking-[0.01em] text-accent-deeper">
          {CATEGORY_LABELS[number.category]}
        </span>
        {number.popular ? (
          <span className="inline-flex items-center gap-1 rounded-pill bg-[#FFEFD6] px-2 py-[3px] text-[10.5px] font-extrabold uppercase tracking-[0.04em] text-[#9A5B00]">
            <Flame className="size-3" strokeWidth={2.6} aria-hidden />
            Популярный
          </span>
        ) : null}
        {isHit ? (
          <span className="rounded-pill bg-accent-deeper px-2 py-[3px] text-[10.5px] font-extrabold uppercase tracking-[0.05em] text-white">
            Хит
          </span>
        ) : null}
        {inCart ? (
          <span
            aria-hidden
            className="ml-auto grid size-[22px] shrink-0 place-items-center rounded-full bg-accent text-white"
          >
            <Check className="size-3.5" strokeWidth={3.5} />
          </span>
        ) : null}
      </div>

      <div className="min-w-0">
        <p className="whitespace-nowrap text-[19px] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums">
          <DigitsHighlight
            text={number.number}
            query={highlightedQuery || number.suffix}
            mode={highlightedQuery ? 'contains' : 'suffix'}
          />
        </p>
        <p
          className="mt-0.5 truncate text-[12.5px] font-semibold leading-snug text-ink-muted"
          title={number.tags.join(' · ')}
        >
          {number.tags.length > 0 ? number.tags.slice(0, 2).join(' · ') : 'Номер МегаФона'}
        </p>
      </div>

      {/* Цена + скидка — одной строкой, как в старой карточке номера. */}
      <div className="mt-auto flex items-end justify-between gap-2 border-t-[1.5px] border-dashed border-line-strong pt-2.5">
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span className="block whitespace-nowrap text-[20px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
            {formatPrice(price)}
          </span>
          {oldPrice !== null ? (
            <s className="block whitespace-nowrap text-[12.5px] font-semibold text-ink-muted tabular-nums">
              {formatPrice(oldPrice)}
            </s>
          ) : (
            <span className="block whitespace-nowrap text-[12.5px] font-semibold text-ink-muted">
              разово
            </span>
          )}
        </div>
        {discount > 0 ? (
          <span className="mb-0.5 whitespace-nowrap rounded-pill bg-accent-deeper px-2 py-1 text-[11.5px] font-extrabold text-white shadow-[0_4px_10px_-6px_rgba(0,122,61,0.8)]">
            −{discount}%
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {inCart ? (
          <Button
            variant="secondary"
            size="sm"
            className="!min-h-10 min-w-0 flex-1 !gap-1.5 !bg-accent-tint !px-2 !text-[13.5px] !text-accent-deeper !shadow-none"
            onClick={cart.openCart}
            aria-label={`${number.number} уже в корзине, открыть корзину`}
          >
            <Check className="size-4" aria-hidden />
            В корзине
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            className="!min-h-10 min-w-0 flex-1 !gap-1.5 !px-2 !text-[14px] !shadow-[0_3px_0_var(--btn-under),0_8px_16px_-12px_rgba(0,122,61,0.55)]"
            onClick={() => cart.addNumber(number)}
            aria-label={`Добавить номер ${number.number} в корзину`}
          >
            <Plus className="size-4 shrink-0" strokeWidth={3} aria-hidden />
            В корзину
          </Button>
        )}
        {actions === 'full' && onDetails ? (
          <button
            type="button"
            onClick={() => onDetails(number)}
            className="group/info inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-pill px-2 text-[10px] font-normal text-secondary transition-colors hover:bg-secondary-tint hover:text-[#5B2179]"
            aria-label={`Подробнее о номере ${number.number}`}
          >
            <Info className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  );
}
