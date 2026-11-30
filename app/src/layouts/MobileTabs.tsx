import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { HelpCircle, Home, ShoppingBag, Smartphone, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectCartTotalItems } from '@/features/cart/cartSelectors';
import { openCart, selectIsCartOpen } from '@/features/ui/uiSlice';
import { MOBILE_TABS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const TAB_ICONS: Record<string, LucideIcon> = {
  '/': Home,
  '/numbers': Smartphone,
  '/tariffs': Zap,
  '/faq': HelpCircle,
};

const tabBase =
  'relative flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold leading-none transition-colors';

function MobileTabLink({ to, label }: { to: string; label: string }) {
  const Icon = TAB_ICONS[to] ?? Home;
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(tabBase, isActive ? 'text-brand-600' : 'text-ink-muted hover:text-ink-soft')
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId="mobile-tab-indicator"
              className="absolute inset-x-3 top-0 h-0.5 rounded-pill bg-brand-500"
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
            />
          ) : null}
          <Icon className="size-5" aria-hidden />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

/**
 * Нижние мобильные табы: fixed, 56px + safe-area-inset-bottom.
 * Показываются только до md. Корзина открывает drawer.
 */
export function MobileTabs() {
  const dispatch = useAppDispatch();
  const count = useAppSelector(selectCartTotalItems);
  const cartOpen = useAppSelector(selectIsCartOpen);

  return (
    <nav
      aria-label="Мобильная навигация"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-lg md:hidden"
    >
      <div className="mx-auto flex h-14 w-full max-w-md items-stretch px-2">
        {MOBILE_TABS.map((tab) => (
          <MobileTabLink key={tab.to} to={tab.to} label={tab.label} />
        ))}

        <button
          type="button"
          onClick={() => dispatch(openCart())}
          aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина'}
          className={cn(
            tabBase,
            cartOpen ? 'text-brand-600' : 'text-ink-muted hover:text-ink-soft',
          )}
        >
          {cartOpen ? (
            <motion.span
              layoutId="mobile-tab-indicator"
              className="absolute inset-x-3 top-0 h-0.5 rounded-pill bg-brand-500"
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
            />
          ) : null}
          <span className="relative">
            <ShoppingBag className="size-5" aria-hidden />
            {count > 0 ? (
              <span className="absolute -right-2.5 -top-2 grid min-w-4 place-items-center rounded-pill bg-brand-500 px-1 text-[9px] font-bold leading-4 text-white">
                {count}
              </span>
            ) : null}
          </span>
          <span>Корзина</span>
        </button>
      </div>
    </nav>
  );
}
