import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { HelpCircle, Home, ShoppingBag, Smartphone, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useCartLines } from '@/api/hooks';
import { openCart, selectIsCartOpen } from '@/features/ui/uiSlice';
import { MOBILE_TABS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const TAB_ICONS: Record<string, LucideIcon> = {
  '/': Home,
  '/numbers': Smartphone,
  '/tariffs': Zap,
  '/faq': HelpCircle,
};

/** Классы таба старого сайта: 56px, иконка 21px, подпись 10.5px, активный — зелёный. */
const tabBase =
  'relative flex h-14 flex-1 flex-col items-center justify-center gap-[3px] overflow-hidden rounded-[12px] px-0.5 pb-[5px] pt-1.5 text-[10.5px] font-bold leading-none text-ink-muted transition-colors duration-150';

function ActiveIndicator() {
  return (
    <motion.span
      aria-hidden
      layoutId="mobile-tab-indicator"
      className="absolute left-1/2 top-0 h-[3px] w-[30px] -translate-x-1/2 rounded-b-[4px] bg-accent"
      transition={{ duration: 0.2, ease: [0.22, 0.8, 0.3, 1] }}
    />
  );
}

function MobileTabLink({ to, label }: { to: string; label: string }) {
  const Icon = TAB_ICONS[to] ?? Home;
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(tabBase, isActive ? 'text-accent-deeper' : 'active:text-accent-deeper')
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? <ActiveIndicator /> : null}
          <Icon className="size-[21px] shrink-0" strokeWidth={2.1} aria-hidden />
          <span className="block max-w-full truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

/**
 * Нижние мобильные табы (структура прежняя): fixed, 56px + safe-area-inset-bottom,
 * 5 табов, показываются только до md. Корзина открывает drawer.
 */
export function MobileTabs() {
  const dispatch = useAppDispatch();
  const { count } = useCartLines();
  const cartOpen = useAppSelector(selectIsCartOpen);

  return (
    <nav
      aria-label="Мобильная навигация"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/97 shadow-[0_-10px_26px_-22px_rgba(12,48,28,0.8)] backdrop-blur-[12px] backdrop-saturate-150 md:hidden"
    >
      <div className="mx-auto flex w-full max-w-[1240px] items-stretch px-0.5">
        {MOBILE_TABS.map((tab) => (
          <MobileTabLink key={tab.to} to={tab.to} label={tab.label} />
        ))}

        <button
          type="button"
          onClick={() => dispatch(openCart())}
          aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина'}
          className={cn(tabBase, cartOpen ? 'text-accent-deeper' : 'active:text-accent-deeper')}
        >
          {cartOpen ? <ActiveIndicator /> : null}
          <span className="relative flex">
            <ShoppingBag className="size-[21px] shrink-0" strokeWidth={2.1} aria-hidden />
            {count > 0 ? (
              <span className="absolute -right-2.5 top-[-6px] grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-accent-deeper px-1 text-[10px] font-extrabold leading-none text-white shadow-[0_0_0_2px_#fff]">
                {count}
              </span>
            ) : null}
          </span>
          <span className="block max-w-full truncate">Корзина</span>
        </button>
      </div>
    </nav>
  );
}
