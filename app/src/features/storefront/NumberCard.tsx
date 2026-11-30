import { Check, Info, Nfc, Store } from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DigitsHighlight } from '@/components/site/DigitsHighlight';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { CATEGORY_LABELS, FORMAT_LABELS, formatPrice } from '@/lib/utils';
import { finalNumberPrice, numberDiscountPercent } from '@/lib/utils';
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
 * Карточка номера: подсветка совпавших цифр, категория, формат, цена со скидкой
 * и добавление в корзину.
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
  const FormatIcon = number.format === 'eSIM' ? Nfc : Store;
  const highlightedQuery = highlightQuery.replace(/\D/g, '');

  return (
    <Card
      className={cn(
        'group flex h-full flex-col gap-4 p-4 transition-[transform,box-shadow,border-color] duration-200',
        'hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift motion-reduce:transform-none sm:p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{CATEGORY_LABELS[number.category]}</Badge>
          <Badge variant="outline" className="gap-1 bg-surface text-[11px]">
            <FormatIcon className="size-3" aria-hidden />
            {FORMAT_LABELS[number.format]}
          </Badge>
        </div>
        {discount > 0 ? <Badge variant="discount">−{discount}%</Badge> : null}
      </div>

      <div className="min-w-0">
        <p className="text-[1.3rem] font-extrabold leading-tight tracking-tight text-ink tabular-nums sm:text-[1.4rem]">
          <DigitsHighlight
            text={number.number}
            query={highlightedQuery || number.suffix}
            mode={highlightedQuery ? 'contains' : 'suffix'}
          />
        </p>
        {number.tags.length > 0 ? (
          <p className="mt-1.5 truncate text-xs text-ink-muted" title={number.tags.join(' · ')}>
            {number.tags.slice(0, 2).join(' · ')}
          </p>
        ) : (
          <p className="mt-1.5 truncate text-xs text-ink-muted">Номер МегаФона</p>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold tracking-tight text-ink tabular-nums">
              {formatPrice(price)}
            </span>
            {oldPrice !== null ? (
              <span className="text-xs font-medium text-ink-muted line-through tabular-nums">
                {formatPrice(oldPrice)}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">разово за номер</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {inCart ? (
          <Button
            variant="secondary"
            className="flex-1"
            onClick={cart.openCart}
            aria-label={`${number.number} уже в корзине, открыть корзину`}
          >
            <Check className="size-4" aria-hidden />
            В корзине
          </Button>
        ) : (
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => cart.addNumber(number)}
            aria-label={`Добавить номер ${number.number} в корзину`}
          >
            В корзину
          </Button>
        )}
        {actions === 'full' && onDetails ? (
          <Button
            variant="outline"
            onClick={() => onDetails(number)}
            aria-label={`Подробнее о номере ${number.number}`}
          >
            <Info className="size-4" aria-hidden />
            <span className="hidden sm:inline">Подробнее</span>
            <span className="sr-only sm:hidden">Подробнее</span>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
