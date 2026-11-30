import { AnimatePresence, motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Phone, ShoppingBag } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Button } from '@/components/ui/button';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectCartTotalItems } from '@/features/cart/cartSelectors';
import { openCart } from '@/features/ui/uiSlice';
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL, MAIN_NAV } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function CartButton({ className }: { className?: string }) {
  const dispatch = useAppDispatch();
  const count = useAppSelector(selectCartTotalItems);

  return (
    <Button
      variant="outline"
      className={cn('relative gap-2 pl-4 pr-4', className)}
      onClick={() => dispatch(openCart())}
      aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина'}
    >
      <ShoppingBag className="size-4" aria-hidden />
      <span className="hidden sm:inline">Корзина</span>
      <AnimatePresence initial={false}>
        {count > 0 ? (
          <motion.span
            key={count}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="grid size-5 place-items-center rounded-pill bg-brand-500 text-[11px] font-bold text-white"
          >
            {count}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </Button>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
          {MAIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'rounded-pill px-3.5 py-2 text-sm font-semibold transition-colors duration-200',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-soft hover:bg-brand-50/70 hover:text-ink',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="hidden items-center gap-2 rounded-pill px-2 py-2 text-sm font-bold text-ink transition-colors hover:text-brand-700 xl:flex"
          >
            <Phone className="size-4 text-brand-500" aria-hidden />
            {CONTACT_PHONE_DISPLAY}
          </a>
          <CartButton />
        </div>
      </div>
    </header>
  );
}
