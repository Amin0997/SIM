import {
  Check,
  Flame,
  Info,
  MessageCircle,
  Phone,
  Plus,
  ShoppingBag,
  Wifi,
} from 'lucide-react';
import type { Tariff } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';
import {
  extraPackages,
  formatGb,
  formatMinutes,
  getMainPackage,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
} from '@/features/storefront/tariff-utils';

interface TariffCardProps {
  tariff: Tariff;
  onDetails?: (tariff: Tariff) => void;
  className?: string;
}

/** Карточка тарифа МегаФона: пакеты, цена и добавление в корзину. */
export function TariffCard({ tariff, onDetails, className }: TariffCardProps) {
  const cart = useCart();
  const inCartQty = useAppSelector(
    (state) =>
      state.cart.items.find((item) => item.kind === 'tariff' && item.id === tariff.id)?.qty ?? 0,
  );
  const main = getMainPackage(tariff);
  const extras = extraPackages(tariff);

  return (
    <Card
      className={cn(
        'group relative flex h-full flex-col overflow-hidden p-0 transition-[transform,box-shadow,border-color] duration-200',
        'hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift motion-reduce:transform-none',
        className,
      )}
    >
      {tariff.popular ? (
        <span className="absolute right-4 top-4 z-10">
          <Badge className="gap-1 shadow-soft">
            <Flame className="size-3" aria-hidden />
            Хит
          </Badge>
        </span>
      ) : null}

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1 pr-14">
          <h3 className="text-base font-extrabold leading-tight tracking-tight text-ink">
            {tariff.name}
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
              {formatPrice(tariff.price)}
            </span>
            <span className="text-xs font-medium text-ink-muted">/ мес</span>
            {tariff.oldPrice !== null ? (
              <span className="text-xs text-ink-muted line-through tabular-nums">
                {formatPrice(tariff.oldPrice)}
              </span>
            ) : null}
          </div>
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">{tariff.description}</p>

        <ul className="flex flex-wrap gap-1.5" aria-label="Пакеты тарифа">
          <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
            <Wifi className="size-3.5" aria-hidden />
            {formatGb(tariffInternet(tariff))}
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
            <Phone className="size-3.5" aria-hidden />
            {formatMinutes(tariffMinutes(tariff))}
          </li>
          {tariffHasSocial(tariff) ? (
            <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
              <MessageCircle className="size-3.5" aria-hidden />
              Соцсети безлимит
            </li>
          ) : null}
        </ul>

        {extras.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {extras.map((pack) => (
              <li key={pack.id} className="flex items-center gap-2 text-xs text-ink-muted">
                <Plus className="size-3.5 shrink-0 text-brand-600" aria-hidden />
                {pack.title}
                {pack.priceAddon ? (
                  <span className="font-semibold text-ink-soft">+{formatPrice(pack.priceAddon)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
          {main ? <span>{main.title}</span> : null}
          <span aria-hidden>·</span>
          <span>{tariff.formats.join(' / ')}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line/70 bg-canvas/40 p-4">
        {inCartQty > 0 ? (
          <Button variant="secondary" className="flex-1" onClick={cart.openCart}>
            <Check className="size-4" aria-hidden />
            В корзине{inCartQty > 1 ? ` · ${inCartQty}` : ''}
          </Button>
        ) : (
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => cart.addTariff(tariff)}
            aria-label={`Добавить тариф ${tariff.name} в корзину`}
          >
            <ShoppingBag className="size-4" aria-hidden />
            В корзину
          </Button>
        )}
        {onDetails ? (
          <Button variant="outline" onClick={() => onDetails(tariff)} aria-label={`Подробнее о тарифе ${tariff.name}`}>
            <Info className="size-4" aria-hidden />
            <span className="hidden sm:inline">Подробнее</span>
            <span className="sr-only sm:hidden">Подробнее</span>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
