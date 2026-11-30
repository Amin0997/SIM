import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Nfc, Phone, Plus, ShoppingBag, Store, Trash2 } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { CartLine } from '@/features/cart/cartSelectors';
import { closeCart, selectIsCartOpen, setCartOpen } from '@/features/ui/uiSlice';
import { useCart } from '@/features/cart/useCart';
import { useAppSelector } from '@/app/hooks';
import { cn, formatPrice, pluralizeRu } from '@/lib/utils';

/** Счётчик количества — `qty` старого сайта: мятная пилюля с круглыми кнопками 36px. */
function QtyStepper({ line }: { line: CartLine }) {
  const { setQty } = useCart();
  return (
    <div className="inline-flex items-center gap-0.5 rounded-pill border-[1.5px] border-line bg-canvas-alt p-0.5">
      <button
        type="button"
        aria-label="Уменьшить количество"
        className="grid size-9 place-items-center rounded-full bg-white text-ink shadow-[0_1px_3px_rgba(12,48,28,0.14)] transition-colors duration-150 hover:bg-accent-tint disabled:opacity-40"
        onClick={() => setQty('tariff', line.id, line.qty - 1)}
        disabled={line.qty <= 1}
      >
        <Minus className="size-4" strokeWidth={2.6} />
      </button>
      <span className="min-w-8 text-center text-[15px] font-extrabold tabular-nums">{line.qty}</span>
      <button
        type="button"
        aria-label="Увеличить количество"
        className="grid size-9 place-items-center rounded-full bg-white text-ink shadow-[0_1px_3px_rgba(12,48,28,0.14)] transition-colors duration-150 hover:bg-accent-tint disabled:opacity-40"
        onClick={() => setQty('tariff', line.id, line.qty + 1)}
        disabled={line.qty >= 99}
      >
        <Plus className="size-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}

/** Строка корзины — `cart-item` старого сайта: 44px иконка, название, цена, удаление. */
function CartLineRow({ line }: { line: CartLine }) {
  const { remove } = useCart();
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -10, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 0.8, 0.3, 1] }}
      className={cn(
        'grid grid-cols-[44px_1fr_auto] items-start gap-3 rounded-md border-[1.5px] border-line bg-surface p-3.5',
        line.kind === 'number' && !line.unavailable && 'border-accent-tint-border bg-[linear-gradient(150deg,#FFFFFF_40%,#F1FCF5)]',
        line.unavailable && 'border-dashed border-line-strong bg-surface-2',
      )}
    >
      <span
        className={cn(
          'grid size-11 place-items-center rounded-[14px] border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper',
          line.unavailable && 'border-line-strong bg-surface text-ink-muted',
        )}
      >
        {line.kind === 'number' ? <Phone className="size-5" aria-hidden /> : <Nfc className="size-5" aria-hidden />}
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            'text-[16.5px] font-bold leading-snug text-ink',
            line.unavailable && 'text-ink-muted line-through decoration-bad/60',
          )}
        >
          {line.title}
        </p>
        <p className="mt-0.5 text-[13.5px] font-semibold text-ink-muted">{line.subtitle}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {line.kind === 'tariff' && !line.unavailable ? <QtyStepper line={line} /> : null}
          <button
            type="button"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-sm px-2 text-[13.5px] font-bold text-ink-muted transition-colors duration-150 hover:bg-bad-tint hover:text-bad"
            onClick={() => remove(line.kind, line.id)}
            aria-label={`Удалить ${line.title} из корзины`}
          >
            <Trash2 className="size-3.5" aria-hidden />
            Убрать
          </button>
        </div>
      </div>
      <p
        className={cn(
          'whitespace-nowrap pt-1 text-right text-[16.5px] font-extrabold text-ink tabular-nums',
          line.unavailable && 'text-ink-muted',
        )}
      >
        {line.unavailable ? '—' : formatPrice(line.total)}
        {line.kind === 'tariff' && !line.unavailable ? (
          <span className="mt-0.5 block text-[12.5px] font-semibold text-ink-muted">
            {formatPrice(line.unitPrice)} / мес
          </span>
        ) : null}
      </p>
    </motion.li>
  );
}

/** Drawer корзины. Состояние открытия — в RTK (ui.isCartOpen). */
export function CartSheet() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useAppSelector(selectIsCartOpen);
  const cart = useCart();
  const { lines, total, count, isLoading } = cart;

  const handleOpenChange = (next: boolean) => {
    dispatch(setCartOpen(next));
  };

  const goTo = (path: string) => {
    dispatch(closeCart());
    if (location.pathname !== path) navigate(path);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="p-0" aria-describedby={undefined}>
        <SheetHeader className="border-b-[1.5px] border-line px-5 pb-4 pr-16 pt-5">
          <SheetTitle>Корзина</SheetTitle>
          <SheetDescription>
            {count > 0
              ? `${count} ${pluralizeRu(count, ['товар', 'товара', 'товаров'])}`
              : 'Пока пусто'}
          </SheetDescription>
        </SheetHeader>

        {isLoading && lines.length === 0 ? (
          <div className="grid flex-1 content-center justify-items-center gap-3 px-6 py-16" aria-busy="true">
            <div className="h-5 w-40 animate-pulse rounded-pill bg-brand-100 motion-reduce:animate-none" />
            <div className="h-[88px] w-full animate-pulse rounded-md bg-brand-100/70 motion-reduce:animate-none" />
            <span className="sr-only">Загрузка корзины</span>
          </div>
        ) : lines.length === 0 ? (
          <div className="grid flex-1 justify-items-center content-center gap-4 px-6 py-14 text-center">
            <span className="grid size-[72px] place-items-center rounded-full border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
              <ShoppingBag className="size-8" aria-hidden />
            </span>
            <div>
              <p className="text-[22px] font-extrabold text-ink">Корзина пуста</p>
              <p className="mx-auto mt-1 max-w-[36ch] text-[15.5px] leading-relaxed text-ink-soft">
                Добавьте красивый номер или тариф МегаФона — подключение займёт пару минут.
              </p>
            </div>
            <Button onClick={() => goTo('/numbers')}>
              Перейти к номерам
              <ArrowRight className="size-[18px]" aria-hidden />
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
              <AnimatePresence initial={false}>
                {lines.map((line) => (
                  <CartLineRow key={line.key} line={line} />
                ))}
              </AnimatePresence>
            </ul>
            <SheetFooter className="border-t-[1.5px] border-line bg-surface px-5 py-4">
              <div className="flex flex-col gap-1.5 border-t-[1.5px] border-dashed border-line-strong pt-3">
                <div className="flex items-center justify-between text-[15.5px] font-semibold text-ink-soft">
                  <span>Доставка</span>
                  <span className="font-bold text-good">Бесплатно</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[19px] font-bold text-ink">Итого</span>
                  <span className="text-[28px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>
              <p className="text-[13px] leading-relaxed text-ink-muted">
                Способ получения — eSIM или SIM в салоне — выберите при оформлении.
              </p>
              <Button size="lg" className="w-full" onClick={() => goTo('/checkout')}>
                Оформить
                <ArrowRight className="size-[18px]" aria-hidden />
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => dispatch(closeCart())}>
                <Store className="size-[18px]" aria-hidden />
                Продолжить покупки
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
