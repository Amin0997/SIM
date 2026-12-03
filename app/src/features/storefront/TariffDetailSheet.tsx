import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  MessageCircle,
  MessageSquare,
  Package,
  Phone,
  ShoppingBag,
  Wifi,
} from 'lucide-react';
import type { Tariff } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { formatPrice } from '@/lib/utils';
import {
  formatGb,
  formatMinutes,
  formatSms,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
  tariffSms,
} from '@/features/storefront/tariff-utils';

interface TariffDetailSheetProps {
  tariff: Tariff | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Подробности тарифа: пакеты, состав, как подключить — в стиле старых модалок. */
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
            <SheetHeader className="border-b-[1.5px] border-line px-5 pb-5 pt-6 pr-16">
              <div className="flex flex-wrap items-center gap-1.5">
                {tariff.popular ? <Badge>Хит линейки</Badge> : null}
                <Badge variant="mint">Доступно как eSIM или в салоне</Badge>
              </div>
              <SheetTitle className="mt-2 text-[clamp(24px,6vw,30px)]">{tariff.name}</SheetTitle>
              <SheetDescription>{tariff.description}</SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <div className="flex flex-wrap items-baseline gap-2 rounded-lg bg-accent-tint px-5 py-4">
                <span className="text-[32px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
                  {formatPrice(tariff.price)}
                </span>
                <span className="text-[14.5px] font-semibold text-ink-soft">/ месяц</span>
                {tariff.oldPrice !== null ? (
                  <s className="text-sm font-semibold text-ink-muted tabular-nums">
                    {formatPrice(tariff.oldPrice)}
                  </s>
                ) : null}
              </div>

              <section aria-labelledby="tariff-packages">
                <h3 id="tariff-packages" className="mb-3 flex items-center gap-2 text-[19px] text-ink">
                  <Package className="size-[18px] text-accent" aria-hidden />
                  Пакеты
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {tariff.packages.map((pack) => (
                    <li key={pack.id} className="rounded-md border-[1.5px] border-line bg-surface p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[15.5px] font-bold text-ink">{pack.title}</p>
                        {pack.priceAddon ? (
                          <span className="whitespace-nowrap text-[13px] font-extrabold text-good">
                            +{formatPrice(pack.priceAddon)} / мес
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] font-semibold text-ink-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <Wifi className="size-3.5 text-accent" aria-hidden />
                          {formatGb(pack.internetGb)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="size-3.5 text-accent" aria-hidden />
                          {formatMinutes(pack.minutes)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MessageSquare className="size-3.5 text-accent" aria-hidden />
                          {formatSms(pack.sms)}
                        </span>
                        {pack.socialUnlimited ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MessageCircle className="size-3.5 text-accent" aria-hidden />
                            Соцсети безлимит
                          </span>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="tariff-includes">
                <h3 id="tariff-includes" className="mb-3 flex items-center gap-2 text-[19px] text-ink">
                  <Check className="size-[18px] text-accent" strokeWidth={3} aria-hidden />
                  Что входит
                </h3>
                <ul className="grid gap-2">
                  {[
                    `Интернет: ${formatGb(tariffInternet(tariff))}`,
                    `Звонки: ${formatMinutes(tariffMinutes(tariff))}`,
                    `СМС: ${formatSms(tariffSms(tariff))}`,
                    tariffHasSocial(tariff) ? 'Безлимит на соцсети и мессенджеры' : 'Пакеты без соцсетей',
                    'Бесплатный перенос номера к МегаФону',
                    'Подключение на выбранный номер MegaTon sim',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-sm border border-line bg-canvas-alt px-3.5 py-2.5 text-[15px] font-semibold text-ink-soft"
                    >
                      <Check className="mt-0.5 size-4 shrink-0 text-good" strokeWidth={3} aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="tariff-how">
                <h3 id="tariff-how" className="mb-3 flex items-center gap-2 text-[19px] text-ink">
                  <ArrowRight className="size-[18px] text-accent" aria-hidden />
                  Как подключить
                </h3>
                <ol className="grid gap-2.5">
                  {[
                    'Выберите номер в каталоге и добавьте его в корзину',
                    'Добавьте тариф — он подключится к выбранному номеру',
                    'Подтвердите заказ и получите eSIM на e-mail или SIM в салоне',
                  ].map((step, index) => (
                    <li key={step} className="grid grid-cols-[30px_1fr] items-start gap-3 text-[15px] text-ink-soft">
                      <span className="grid size-[30px] place-items-center rounded-full bg-secondary-tint text-[15px] font-extrabold text-[#5B2179]">
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </section>

              <div className="flex items-start gap-2.5 rounded-md border border-line bg-canvas-alt px-4 py-3 text-[13.5px] font-semibold leading-relaxed text-ink-muted">
                <Package className="mt-0.5 size-4 shrink-0 text-accent-dark" aria-hidden />
                {hasNumber
                  ? 'Номер уже в корзине — тариф добавится к нему.'
                  : 'Сначала выберите номер: тариф подключается к номеру из шага 1.'}
              </div>
            </div>

            <SheetFooter className="border-t-[1.5px] border-line bg-surface px-5 py-4">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                {inCart ? (
                  <Button variant="secondary" className="flex-1" onClick={cart.openCart}>
                    <Check className="size-[18px]" aria-hidden />
                    Уже в корзине
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    onClick={() => cart.addTariff(tariff)}
                    aria-label={`Добавить тариф ${tariff.name} в корзину`}
                  >
                    <ShoppingBag className="size-[18px]" aria-hidden />
                    В корзину
                  </Button>
                )}
                {!hasNumber ? (
                  <Button variant="ghost" onClick={goToNumbers}>
                    Выбрать номер
                    <ArrowRight className="size-[18px]" aria-hidden />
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
