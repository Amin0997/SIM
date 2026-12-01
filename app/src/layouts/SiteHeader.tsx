import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Phone, ShoppingBag } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Button } from '@/components/ui/button';
import { useAppDispatch } from '@/app/hooks';
import { useCartLines } from '@/api/hooks';
import { openCart } from '@/features/ui/uiSlice';
import { CONTACT_HOURS, CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL, MAIN_NAV } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Кнопка корзины в шапке: зелёная pill с счётчиком в светлой «таблетке». */
export function CartButton({ className }: { className?: string }) {
  const dispatch = useAppDispatch();
  const { count } = useCartLines();

  return (
    <Button
      variant="primary"
      className={cn('relative gap-2 pl-4 pr-3.5', className)}
      onClick={() => dispatch(openCart())}
      aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина'}
    >
      <ShoppingBag className="size-[18px]" aria-hidden />
      <span className="hidden md:inline">Корзина</span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={count}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.7, opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 0.8, 0.3, 1] }}
          className="grid h-[26px] min-w-[26px] place-items-center rounded-pill bg-mint-ink px-[7px] text-[14px] font-extrabold text-accent-deeper shadow-[inset_0_0_0_1.5px_rgba(0,122,61,0.18)]"
          data-empty={count === 0 || undefined}
        >
          {count}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

/** Шапка старого сайта: sticky, blur, min-height 76px, pill-навигация, телефон, корзина. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-canvas/88 backdrop-blur-[14px] backdrop-saturate-150 transition-[border-color,box-shadow,background-color] duration-200',
        scrolled
          ? 'border-line bg-canvas/96 shadow-[0_10px_30px_-24px_rgba(12,48,28,0.6)]'
          : 'border-transparent',
      )}
    >
      <div className="mx-auto flex min-h-[60px] w-full max-w-[1240px] items-center gap-2 px-4 sm:px-6 md:min-h-[76px] md:gap-4 lg:px-10">
        <Brand />

        <nav className="mx-auto hidden md:block" aria-label="Основная навигация">
          <ul className="flex items-center gap-0.5">
            {MAIN_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-11 items-center rounded-pill px-2.5 py-2 text-[15px] font-bold text-ink-soft transition-colors duration-160 lg:px-3.5 lg:text-base',
                      isActive
                        ? 'bg-accent-tint text-ink shadow-[inset_0_0_0_1.5px_rgba(0,185,86,0.22)]'
                        : 'hover:bg-accent-tint hover:text-ink',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="hidden min-h-11 items-center gap-2.5 rounded-pill px-2.5 py-1.5 text-ink transition-colors duration-160 hover:bg-accent-tint xl:inline-flex"
          >
            <Phone className="size-[18px] shrink-0 text-accent-dark" strokeWidth={2.3} aria-hidden />
            <span className="flex flex-col leading-[1.15]">
              <span className="whitespace-nowrap text-base font-extrabold">
                {CONTACT_PHONE_DISPLAY}
              </span>
              <span className="text-[12.5px] font-semibold text-ink-muted">{CONTACT_HOURS}</span>
            </span>
          </a>
          <CartButton />
        </div>
      </div>
    </header>
  );
}
