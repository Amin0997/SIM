import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as Popover from '@radix-ui/react-popover';
import { NavLink } from 'react-router-dom';
import { ChevronDown, Phone, ShoppingBag } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { MESSENGER_BRAND_BG, MESSENGER_ICONS } from '@/components/site/MessengerLinks';
import { Button } from '@/components/ui/button';
import { useAppDispatch } from '@/app/hooks';
import { useCartLines } from '@/api/hooks';
import { openCart } from '@/features/ui/uiSlice';
import {
  CONTACT_HOURS,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  MAIN_NAV,
  MESSENGERS,
  SECOND_PHONE_DISPLAY,
  SECOND_PHONE_TEL,
} from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Спокойная кнопка «Контакты» в шапке с поповером: сначала телефон, ниже кнопки мессенджеров. */
function ContactsMenu() {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label="Контакты"
          title="Контакты"
          className={cn(
            'group inline-flex size-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-pill border border-line-strong/75 bg-surface/75 p-0 text-[14.5px] font-semibold text-ink-soft xl:h-10 xl:w-auto xl:px-3',
            'transition-[background-color,border-color,color] duration-150',
            'hover:border-accent-tint-border hover:bg-surface hover:text-ink',
            'data-[state=open]:border-accent-tint-border data-[state=open]:bg-accent-tint/70 data-[state=open]:text-accent-deeper',
            'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary',
          )}
        >
          <Phone className="size-4 shrink-0 text-accent-dark" strokeWidth={2.1} aria-hidden />
          <span className="hidden xl:inline">Контакты</span>
          <ChevronDown
            className="hidden size-3.5 shrink-0 text-ink-muted transition-transform duration-150 group-data-[state=open]:rotate-180 xl:inline"
            aria-hidden
          />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className={cn(
            'z-50 w-[min(316px,calc(100vw-24px))] rounded-xl border-[1.5px] border-line bg-surface p-4 text-ink shadow-[0_20px_48px_-20px_rgba(12,48,28,0.38)] focus:outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          )}
        >
          <div className="flex flex-col gap-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.07em] text-ink-muted">
              Позвонить нам
            </p>
            <a
              href={`tel:${CONTACT_PHONE_TEL}`}
              className="mt-0.5 inline-flex items-center gap-2 rounded-md py-1 text-[19px] font-extrabold tracking-tight text-ink transition-colors hover:text-accent-dark"
            >
              <Phone className="size-[18px] shrink-0 text-accent-dark" strokeWidth={2.3} aria-hidden />
              <span>{CONTACT_PHONE_DISPLAY}</span>
            </a>
            <p className="text-[12.5px] font-semibold text-ink-muted">{CONTACT_HOURS}</p>
            <a
              href={`tel:${SECOND_PHONE_TEL}`}
              className="mt-1 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-ink-soft transition-colors hover:text-accent-dark"
              aria-label={`Городской телефон: ${SECOND_PHONE_DISPLAY}`}
            >
              <span>{SECOND_PHONE_DISPLAY}</span>
              <span className="text-[12px] font-semibold text-ink-muted">городской</span>
            </a>
          </div>

          <div className="my-3.5 h-px bg-line" aria-hidden />

          <div>
            <p className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.07em] text-ink-muted">
              Мессенджеры
            </p>
            <ul className="grid grid-cols-2 gap-2">
              {MESSENGERS.map((messenger) => {
                const Icon = MESSENGER_ICONS[messenger.id];
                return (
                  <li key={messenger.id}>
                    <a
                      href={messenger.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={messenger.ariaLabel}
                      className="flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-canvas-alt/70 px-2 py-1.5 text-[13px] font-bold text-ink-soft transition-[border-color,background-color,color] duration-150 hover:border-accent-tint-border hover:bg-accent-tint/55 hover:text-ink"
                    >
                      <span
                        className={cn(
                          'grid size-7 shrink-0 place-items-center rounded-full text-white [&_svg]:size-[15px]',
                          MESSENGER_BRAND_BG[messenger.id],
                        )}
                      >
                        <Icon />
                      </span>
                      <span className="truncate">{messenger.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Кнопка корзины в шапке: зелёная pill с счётчиком в светлой «таблетке». */
export function CartButton({ className }: { className?: string }) {
  const dispatch = useAppDispatch();
  const { count } = useCartLines();

  return (
    <Button
      variant="primary"
      className={cn(
        'relative shrink-0 gap-1.5 pl-3 pr-2.5 lg:gap-2 lg:pl-3.5 lg:pr-3 xl:pl-4 xl:pr-3.5',
        className,
      )}
      onClick={() => dispatch(openCart())}
      aria-label={count > 0 ? `Корзина, товаров: ${count}` : 'Корзина'}
    >
      <ShoppingBag className="size-[18px]" aria-hidden />
      <span className="hidden lg:inline">Корзина</span>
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
      <div className="mx-auto flex min-h-[60px] w-full max-w-[1240px] items-center gap-2 px-3 sm:px-6 md:min-h-[76px] md:gap-2.5 md:px-4 lg:gap-3 lg:px-6 xl:gap-4 xl:px-10">
        <Brand
          iconClassName="max-lg:h-8"
          textClassName="max-lg:ml-2 max-lg:[&>span:first-child]:text-[18px] max-lg:[&>span:last-child]:text-[9px] max-lg:[&>span:last-child]:translate-y-[-5px]"
        />

        <nav className="mx-auto hidden shrink-0 md:block" aria-label="Основная навигация">
          <ul className="flex items-center gap-0.5">
            {MAIN_NAV.map((item) => (
              <li key={item.to} className="shrink-0">
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-11 items-center whitespace-nowrap rounded-pill px-2 py-2 text-[13px] font-bold text-ink-soft transition-colors duration-160 lg:px-2 lg:text-[14px] xl:px-3.5 xl:text-base',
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

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-2.5 xl:gap-3">
          <span className="hidden h-6 w-px shrink-0 bg-line-strong/80 md:block" aria-hidden />
          <ContactsMenu />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
