import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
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
import { selectCartLines, selectCartTotal, selectCartTotalItems } from '@/features/cart/cartSelectors';
import type { CartLine } from '@/features/cart/cartSelectors';
import { closeCart, selectIsCartOpen, setCartOpen } from '@/features/ui/uiSlice';
import { useCart } from '@/features/cart/useCart';
import { formatPrice, pluralizeRu } from '@/lib/utils';

function QtyStepper({ line }: { line: CartLine }) {
  const { setQty } = useCart();
  return (
    <div className="inline-flex items-center rounded-pill border border-line-strong bg-surface">
      <button
        type="button"
        aria-label="Уменьшить количество"
        className="grid size-8 place-items-center rounded-pill text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:opacity-40"
        onClick={() => setQty('tariff', line.id, line.qty - 1)}
        disabled={line.qty <= 1}
      >
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{line.qty}</span>
      <button
        type="button"
        aria-label="Увеличить количество"
        className="grid size-8 place-items-center rounded-pill text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:opacity-40"
        onClick={() => setQty('tariff', line.id, line.qty + 1)}
        disabled={line.qty >= 99}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

function CartLineRow({ line }: { line: CartLine }) {
  const { remove } = useCart();
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -12, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
      className="rounded-card border border-line bg-canvas/60 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-bold text-ink">{line.title}</p>
            <Badge variant="outline" className="bg-surface">
              {line.kind === 'number' ? 'Номер' : 'Тариф'}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">{line.subtitle}</p>
          {line.kind === 'tariff' ? (
            <p className="mt-2 text-xs text-ink-muted">
              {formatPrice(line.unitPrice)} / мес × {line.qty}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={`Удалить ${line.title} из корзины`}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600"
          onClick={() => remove(line.kind, line.id)}
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        {line.kind === 'tariff' ? (
          <QtyStepper line={line} />
        ) : (
          <span className="text-xs text-ink-muted">Количество: 1</span>
        )}
        <p className="text-base font-extrabold tabular-nums text-ink">{formatPrice(line.total)}</p>
      </div>
    </motion.li>
  );
}

/** Drawer корзины. Состояние открытия — в RTK (ui.isCartOpen). */
export function CartSheet() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useAppSelector(selectIsCartOpen);
  const lines = useAppSelector(selectCartLines);
  const total = useAppSelector(selectCartTotal);
  const count = useAppSelector(selectCartTotalItems);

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
        <SheetHeader className="border-b border-line px-5 pb-4 pt-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <ShoppingBag className="size-4" aria-hidden />
            </span>
            <div>
              <SheetTitle>Корзина</SheetTitle>
              <SheetDescription>
                {count > 0
                  ? `${count} ${pluralizeRu(count, ['товар', 'товара', 'товаров'])}`
                  : 'Пока пусто'}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-500">
              <ShoppingBag className="size-7" aria-hidden />
            </span>
            <div>
              <p className="text-base font-bold text-ink">Корзина пуста</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Добавьте красивый номер или тариф МегаФона — подключение займёт пару минут.
              </p>
            </div>
            <Button onClick={() => goTo('/numbers')}>
              Перейти к номерам
              <ArrowRight className="size-4" aria-hidden />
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
            <SheetFooter className="border-t border-line bg-surface px-5 py-4">
              <Separator />
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-semibold text-ink-soft">Итого</span>
                <span className="text-xl font-extrabold tabular-nums text-ink">
                  {formatPrice(total)}
                </span>
              </div>
              <Button size="lg" className="w-full" onClick={() => goTo('/checkout')}>
                Оформить
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => dispatch(closeCart())}>
                Продолжить покупки
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
