import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  MessageCircle,
  Nfc,
  Package,
  Phone,
  ShoppingBag,
  Store,
  Wifi,
} from 'lucide-react';
import type { Tariff } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { formatPrice } from '@/lib/utils';
import {
  formatGb,
  formatMinutes,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
} from '@/features/storefront/tariff-utils';

interface TariffDetailSheetProps {
  tariff: Tariff | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Подробности тарифа: пакеты, состав, как подключить. */
export function TariffDetailSheet({ tariff, open, onOpenChange }: TariffDetailSheetProps) {
  const navigate = useNavigate();
  const cart = useCart();
  const inCart = useAppSelector((state) =>
    state.cart.items.some((item) => item.kind === 'tariff' && item.id === tariff?.id),
  );
  const hasNumber = useAppSelector((state) =>
    state.cart.items.some((item) => item.kind === 'number'),
  );

  const goToNumbers = () => {
    onOpenChange(false);
    navigate('/numbers');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-md gap-0 p-0">
        {tariff ? (
          <>
            <SheetHeader className="border-b border-line px-5 pb-5 pr-14 pt-6">
              <div className="flex flex-wrap items-center gap-1.5">
                {tariff.popular ? <Badge>Хит линейки</Badge> : null}
                {tariff.formats.map((format) => (
                  <Badge key={format} variant="outline" className="gap-1 bg-surface">
                    {format === 'eSIM' ? (
                      <Nfc className="size-3" aria-hidden />
                    ) : (
                      <Store className="size-3" aria-hidden />
                    )}
                    {format}
                  </Badge>
                ))}
              </div>
              <SheetTitle className="mt-2 text-2xl">{tariff.name}</SheetTitle>
              <SheetDescription>{tariff.description}</SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <div className="flex items-baseline gap-2 rounded-card border border-brand-200 bg-brand-50/70 p-4">
                <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
                  {formatPrice(tariff.price)}
                </span>
                <span className="text-sm font-medium text-ink-muted">/ месяц</span>
                {tariff.oldPrice !== null ? (
                  <span className="text-sm text-ink-muted line-through tabular-nums">
                    {formatPrice(tariff.oldPrice)}
                  </span>
                ) : null}
              </div>

              <section aria-labelledby="tariff-packages">
                <h3 id="tariff-packages" className="text-sm font-bold text-ink">
                  Пакеты
                </h3>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {tariff.packages.map((pack) => (
                    <li
                      key={pack.id}
                      className="rounded-xl border border-line bg-surface p-3.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold text-ink">{pack.title}</p>
                        {pack.priceAddon ? (
                          <span className="text-xs font-semibold text-brand-700">
                            +{formatPrice(pack.priceAddon)} / мес
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <Wifi className="size-3.5 text-brand-600" aria-hidden />
                          {formatGb(pack.internetGb)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="size-3.5 text-brand-600" aria-hidden />
                          {formatMinutes(pack.minutes)}
                        </span>
                        {pack.socialUnlimited ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MessageCircle className="size-3.5 text-brand-600" aria-hidden />
                            Соцсети безлимит
                          </span>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="tariff-includes">
                <h3 id="tariff-includes" className="text-sm font-bold text-ink">
                  Что входит
                </h3>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {[
                    `Интернет: ${formatGb(tariffInternet(tariff))}`,
                    `Звонки: ${formatMinutes(tariffMinutes(tariff))}`,
                    tariffHasSocial(tariff) ? 'Безлимит на соцсети и мессенджеры' : 'Пакеты без соцсетей',
                    'Бесплатный перенос номера к МегаФону',
                    'Подключение на выбранный номер MegaTon sim',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-ink-soft">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="tariff-how">
                <h3 id="tariff-how" className="text-sm font-bold text-ink">
                  Как подключить
                </h3>
                <ol className="mt-3 flex flex-col gap-3">
                  {[
                    'Выберите номер в каталоге и добавьте его в корзину',
                    'Добавьте тариф — он подключится к выбранному номеру',
                    'Подтвердите заказ и получите eSIM на e-mail или SIM в салоне',
                  ].map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-sm text-ink-soft">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </section>

              <div className="flex items-start gap-2.5 rounded-card border border-line bg-canvas/60 p-4 text-xs leading-relaxed text-ink-muted">
                <Package className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                {hasNumber
                  ? 'Номер уже в корзине — тариф добавится к нему.'
                  : 'Сначала выберите номер: тариф подключается к номеру из шага 1.'}
              </div>
            </div>

            <SheetFooter className="border-t border-line bg-surface px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                {inCart ? (
                  <Button variant="secondary" className="flex-1" onClick={cart.openCart}>
                    <Check className="size-4" aria-hidden />
                    Уже в корзине
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    onClick={() => cart.addTariff(tariff)}
                    aria-label={`Добавить тариф ${tariff.name} в корзину`}
                  >
                    <ShoppingBag className="size-4" aria-hidden />
                    В корзину
                  </Button>
                )}
                {!hasNumber ? (
                  <Button variant="outline" onClick={goToNumbers}>
                    Выбрать номер
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                ) : null}
              </div>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
