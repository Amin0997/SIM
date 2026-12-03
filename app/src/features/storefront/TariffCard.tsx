import { Check, Flame, Info, MessageCircle, Phone, Plus, ShoppingBag, Wifi } from 'lucide-react';
import type { Tariff } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';
import {
  extraPackages,
  formatGb,
  formatMinutes,
  getMainPackage,
  smsShort,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
  tariffSms,
} from '@/features/storefront/tariff-utils';

interface TariffCardProps {
  tariff: Tariff;
  onDetails?: (tariff: Tariff) => void;
  className?: string;
}

/**
 * Карточка тарифа старого сайта (`offer-card`): 1.5px рамка, радиус 24px,
 * «плашки» пакетов в две колонки, перки, пунктирный разделитель у цены.
 * Вместо формата получения — нейтральная подпись «Доступно как eSIM или в салоне».
 */
export function TariffCard({ tariff, onDetails, className }: TariffCardProps) {
  const cart = useCart();
  const inCartQty = useAppSelector(
    (state) =>
      state.cart.items.find((item) => item.kind === 'tariff' && item.id === tariff.id)?.qty ?? 0,
  );
  const main = getMainPackage(tariff);
  const extras = extraPackages(tariff);

  return (
    <article
      className={cn(
        'group card-lift relative flex h-full flex-col rounded-lg border-[1.5px] border-line bg-surface px-5 pb-5 pt-5 shadow-soft',
        'hover:border-accent hover:shadow-lift',
        tariff.popular && 'border-[#CDEEDD]',
        className,
      )}
    >
      {tariff.popular ? (
        <span className="absolute -top-3 right-4 z-[2] rotate-[4deg] rounded-[10px] bg-accent-deeper px-3 py-[5px] text-[12.5px] font-extrabold tracking-[0.02em] text-mint-ink shadow-[0_6px_12px_-6px_rgba(0,122,61,0.8)]">
          Хит линейки
        </span>
      ) : null}

      <div className="mb-3.5 flex items-center justify-between gap-2.5 pt-1.5">
        <span className="flex min-w-0 items-center gap-2">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt=""
            width={38}
            height={28}
            className="h-9 w-auto shrink-0 object-contain"
            aria-hidden
          />
          <span className="truncate text-[14.5px] font-bold text-ink-muted">MegaTonSim</span>
        </span>
        {tariff.popular ? (
          <Badge variant="mint" size="sm" className="gap-1">
            <Flame className="size-3.5" aria-hidden />
            Выбор клиентов
          </Badge>
        ) : null}
      </div>

      <h3 className="mb-3.5 text-[21px] font-extrabold leading-snug tracking-tight text-ink">
        {tariff.name}
      </h3>

      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="flex flex-col gap-px rounded-sm border border-line bg-canvas-alt px-2.5 py-2.5">
          <span className="text-[11.5px] font-bold uppercase tracking-[0.03em] text-ink-muted">
            Интернет
          </span>
          <b className="truncate text-[15.5px] font-extrabold text-ink">
            {formatGb(tariffInternet(tariff))}
          </b>
        </div>
        <div className="flex flex-col gap-px rounded-sm border border-line bg-canvas-alt px-2.5 py-2.5">
          <span className="text-[11.5px] font-bold uppercase tracking-[0.03em] text-ink-muted">
            Минуты
          </span>
          <b className="truncate text-[15.5px] font-extrabold text-ink">
            {formatMinutes(tariffMinutes(tariff))}
          </b>
        </div>
        <div className="flex flex-col gap-px rounded-sm border border-line bg-canvas-alt px-2.5 py-2.5">
          <span className="text-[11.5px] font-bold uppercase tracking-[0.03em] text-ink-muted">
            СМС
          </span>
          <b className="truncate text-[15.5px] font-extrabold text-ink">
            {smsShort(tariffSms(tariff))}
          </b>
        </div>
        <div className="col-span-3 flex flex-col gap-px rounded-sm border border-line bg-canvas-alt px-3 py-2.5">
          <span className="text-[12.5px] font-bold uppercase tracking-[0.04em] text-ink-muted">
            Подключение
          </span>
          <b className="text-[15.5px] font-extrabold text-ink">eSIM или SIM в салоне</b>
        </div>
      </div>

      {extras.length > 0 ? (
        <ul className="mb-3 flex flex-col gap-1.5">
          {extras.map((pack) => (
            <li key={pack.id} className="flex items-center gap-2 text-[13px] font-semibold text-ink-muted">
              <Plus className="size-3.5 shrink-0 text-accent" strokeWidth={3} aria-hidden />
              <span className="min-w-0 truncate">{pack.title}</span>
              {pack.priceAddon ? (
                <span className="ml-auto whitespace-nowrap font-bold text-ink-soft">
                  +{formatPrice(pack.priceAddon)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mb-4 flex min-h-[26px] flex-wrap gap-1.5">
        {tariffHasSocial(tariff) ? (
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-good-tint px-2.5 py-1 text-[13px] font-bold text-accent-deeper">
            <MessageCircle className="size-3.5" aria-hidden />
            Соцсети безлимит
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-canvas-alt px-2.5 py-1 text-[13px] font-bold text-ink-muted">
          <Wifi className="size-3.5" aria-hidden />
          Без роуминга
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-canvas-alt px-2.5 py-1 text-[13px] font-bold text-ink-muted">
          <Phone className="size-3.5" aria-hidden />
          Перенос номера
        </span>
      </div>

      {main ? (
        <p className="mb-3 text-[13.5px] font-semibold text-ink-muted">{main.title}</p>
      ) : null}

      <div className="mt-auto flex items-end justify-between gap-2.5 border-t-[1.5px] border-dashed border-line-strong pt-3.5">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <b className="text-[30px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
              {formatPrice(tariff.price)}
            </b>
            <span className="text-[14.5px] font-semibold text-ink-muted">/ мес</span>
          </div>
          {tariff.oldPrice !== null ? (
            <s className="mt-1 block text-[13px] font-semibold text-ink-muted tabular-nums">
              {formatPrice(tariff.oldPrice)}
            </s>
          ) : null}
        </div>
        <p className="text-right text-[13.5px] font-bold text-good">Без платы за SIM</p>
      </div>

      <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2">
        {inCartQty > 0 ? (
          <Button variant="secondary" onClick={cart.openCart} className="!px-4 !text-base">
            <Check className="size-[18px]" aria-hidden />
            В корзине{inCartQty > 1 ? ` · ${inCartQty}` : ''}
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => cart.addTariff(tariff)}
            className="!px-4 !text-base"
            aria-label={`Добавить тариф ${tariff.name} в корзину`}
          >
            <ShoppingBag className="size-[18px]" aria-hidden />
            В корзину
          </Button>
        )}
        {onDetails ? (
          <button
            type="button"
            onClick={() => onDetails(tariff)}
            aria-label={`Подробнее о тарифе ${tariff.name}`}
            className="retro-icon-btn"
          >
            <Info className="size-[18px]" aria-hidden />
          </button>
        ) : null}
      </div>
    </article>
  );
}
