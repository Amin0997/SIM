import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Flame,
  Info,
  Nfc,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react';
import type { PhoneNumber } from '@/types';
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
import { DigitsHighlight } from '@/components/site/DigitsHighlight';
import { useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import {
  CATEGORY_LABELS,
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

/** Подробная карточка номера в выезжающей панели — оформление как у «d-модалки» старого сайта. */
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
            <SheetHeader className="border-b-[1.5px] border-line px-5 pb-5 pt-6 pr-16">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{CATEGORY_LABELS[number.category]}</Badge>
                {number.popular ? (
                  <Badge variant="mint" className="gap-1">
                    <Flame className="size-3.5" aria-hidden />
                    Популярный
                  </Badge>
                ) : null}
                {numberDiscountPercent(number) > 0 ? (
                  <Badge variant="discount">−{numberDiscountPercent(number)}%</Badge>
                ) : null}
              </div>
              <SheetTitle className="mt-2 text-[clamp(24px,6vw,30px)] tabular-nums">
                <DigitsHighlight text={number.number} query={number.suffix} mode="suffix" />
              </SheetTitle>
              <SheetDescription>
                Номер МегаФона {number.tags.length > 0 ? `· ${number.tags.join(' · ')}` : ''}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-tint px-5 py-4">
                <div>
                  <p className="text-[14.5px] font-semibold text-ink-soft">Стоимость номера</p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-[32px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
                      {formatPrice(finalNumberPrice(number))}
                    </span>
                    {numberOldPrice(number) !== null ? (
                      <s className="text-sm font-semibold text-ink-muted tabular-nums">
                        {formatPrice(numberOldPrice(number) ?? 0)}
                      </s>
                    ) : null}
                  </div>
                </div>
                <Wallet className="size-7 shrink-0 text-accent-dark" aria-hidden />
              </div>

              <section aria-labelledby="number-specs">
                <h3
                  id="number-specs"
                  className="mb-3 flex items-center gap-2 text-[19px] text-ink"
                >
                  <Info className="size-[18px] text-accent" aria-hidden />
                  Характеристики
                </h3>
                <dl className="grid gap-2">
                  {[
                    ['Оператор', 'МегаФон'],
                    ['Категория', CATEGORY_LABELS[number.category]],
                    ['Последние 4 цифры', number.suffix],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 rounded-sm border border-line bg-canvas-alt px-3.5 py-2.5"
                    >
                      <dt className="text-[13.5px] font-bold uppercase tracking-[0.04em] text-ink-muted">
                        {label}
                      </dt>
                      <dd className="text-[15.5px] font-bold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 flex items-start gap-2 rounded-md border-[1.5px] border-accent-tint-border bg-accent-tint px-3.5 py-3 text-[14.5px] font-semibold leading-snug text-accent-deeper">
                  <Nfc className="mt-0.5 size-4 shrink-0" aria-hidden />
                  Доступно как eSIM или в салоне
                </p>
              </section>

              <section aria-labelledby="number-includes">
                <h3
                  id="number-includes"
                  className="mb-3 flex items-center gap-2 text-[19px] text-ink"
                >
                  <Check className="size-[18px] text-accent" strokeWidth={3} aria-hidden />
                  Что входит
                </h3>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    'Номер МегаФона на ваше имя',
                    'QR-код eSIM и инструкция на e-mail',
                    'Бронь SIM-карты в салоне на 3 дня',
                    'Поддержка на всех этапах подключения',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-sm border border-line bg-canvas-alt px-3.5 py-3 text-[15px] font-semibold text-ink-soft"
                    >
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-good"
                        strokeWidth={3}
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="number-delivery" className="rounded-md bg-good-tint px-4 py-3.5">
                <h3
                  id="number-delivery"
                  className="flex items-center gap-2 text-[17px] font-bold text-[#006633]"
                >
                  <BadgeCheck className="size-4" aria-hidden />
                  Как получить
                </h3>
                <p className="mt-1.5 text-[14.5px] font-semibold leading-relaxed text-[#006633]">
                  eSIM приходит на e-mail за 5 минут после подтверждения заказа, либо SIM-карту
                  выдадут по паспорту в салоне МегаФона — бронь держим 3 дня. Способ получения
                  выбираете при оформлении.
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-[13.5px] font-bold text-[#006633]">
                  <Store className="size-4" aria-hidden />
                  Возврат в течение 14 дней, если SIM не активирована
                </p>
              </section>

              <p className="text-[13.5px] leading-relaxed text-ink-muted">
                Тариф подключается отдельным шагом — к уже выбранному номеру. Можно оформить номер
                без тарифа и вернуться к выбору позже.
              </p>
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
                    onClick={() => cart.addNumber(number)}
                    aria-label={`Добавить номер ${number.number} в корзину`}
                  >
                    <ShoppingBag className="size-[18px]" aria-hidden />
                    В корзину
                  </Button>
                )}
                <Button variant="ghost" onClick={goToTariffs}>
                  Подобрать тариф
                  <ArrowRight className="size-[18px]" aria-hidden />
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
