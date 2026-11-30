import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Nfc,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { DigitsHighlight } from '@/components/site/DigitsHighlight';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  formatPrice,
  finalNumberPrice,
  numberDiscountPercent,
} from '@/lib/utils';
import { numberOldPrice } from '@/features/storefront/number-utils';

interface NumberDetailSheetProps {
  number: PhoneNumber | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Подробная карточка номера в выезжающей панели. */
export function NumberDetailSheet({ number, open, onOpenChange }: NumberDetailSheetProps) {
  const navigate = useNavigate();
  const cart = useCart();
  const inCart = useAppSelector((state) =>
    state.cart.items.some((item) => item.kind === 'number' && item.id === number?.id),
  );

  const goToTariffs = () => {
    onOpenChange(false);
    navigate('/tariffs');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-md gap-0 p-0">
        {number ? (
          <>
            <SheetHeader className="border-b border-line px-5 pb-5 pr-14 pt-6">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{CATEGORY_LABELS[number.category]}</Badge>
                <Badge variant="outline" className="gap-1 bg-surface">
                  {number.format === 'eSIM' ? (
                    <Nfc className="size-3" aria-hidden />
                  ) : (
                    <Store className="size-3" aria-hidden />
                  )}
                  {FORMAT_LABELS[number.format]}
                </Badge>
                {numberDiscountPercent(number) > 0 ? (
                  <Badge variant="discount">−{numberDiscountPercent(number)}%</Badge>
                ) : null}
              </div>
              <SheetTitle className="mt-2 text-2xl tabular-nums">
                <DigitsHighlight text={number.number} query={number.suffix} mode="suffix" />
              </SheetTitle>
              <SheetDescription>
                Номер МегаФона {number.tags.length > 0 ? `· ${number.tags.join(' · ')}` : ''}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <div className="rounded-card border border-brand-200 bg-brand-50/70 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                      Стоимость номера
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
                        {formatPrice(finalNumberPrice(number))}
                      </span>
                      {numberOldPrice(number) !== null ? (
                        <span className="text-sm text-ink-muted line-through tabular-nums">
                          {formatPrice(numberOldPrice(number) ?? 0)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <Wallet className="size-6 shrink-0 text-brand-500" aria-hidden />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  Оплата один раз. Абонентская плата тарифа — отдельно, после выбора тарифа.
                </p>
              </div>

              <section aria-labelledby="number-specs">
                <h3 id="number-specs" className="text-sm font-bold text-ink">
                  Характеристики
                </h3>
                <dl className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
                  {[
                    ['Оператор', 'МегаФон'],
                    ['Формат получения', FORMAT_LABELS[number.format]],
                    ['Категория', CATEGORY_LABELS[number.category]],
                    ['Последние 4 цифры', number.suffix],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5">
                      <dt className="text-xs text-ink-muted">{label}</dt>
                      <dd className="text-sm font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="number-includes">
                <h3 id="number-includes" className="text-sm font-bold text-ink">
                  Что входит
                </h3>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {[
                    'Номер МегаФона, оформленный на ваше имя',
                    number.format === 'eSIM'
                      ? 'QR-код eSIM и инструкция по установке на e-mail'
                      : 'Бронь SIM-карты в салоне МегаФона на 3 дня',
                    'Поддержка на всех этапах подключения',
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

              <section aria-labelledby="number-delivery" className="rounded-card border border-line bg-canvas/60 p-4">
                <h3 id="number-delivery" className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Clock className="size-4 text-brand-600" aria-hidden />
                  Как получить
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {number.format === 'eSIM'
                    ? 'eSIM приходит на e-mail за 5 минут после подтверждения заказа — сканируете QR-код в настройках телефона и пользуетесь связью.'
                    : 'Забронируем номер в салоне МегаФона. Адрес и детали брони придут в SMS, SIM-карту выдадут по паспорту.'}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                  <BadgeCheck className="size-4" aria-hidden />
                  Возврат в течение 14 дней, если SIM не активирована
                </p>
              </section>

              <Separator />
              <p className="text-xs leading-relaxed text-ink-muted">
                Тариф подключается отдельным шагом — к уже выбранному номеру. Можно оформить номер
                без тарифа и вернуться к выбору позже.
              </p>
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
                    onClick={() => cart.addNumber(number)}
                    aria-label={`Добавить номер ${number.number} в корзину`}
                  >
                    <ShoppingBag className="size-4" aria-hidden />
                    В корзину
                  </Button>
                )}
                <Button variant="outline" onClick={goToTariffs}>
                  Подобрать тариф
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
