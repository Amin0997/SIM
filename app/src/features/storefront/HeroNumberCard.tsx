import { motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, Nfc, QrCode, Store } from 'lucide-react';
import type { StorefrontCard } from '@/types';
import { cn, formatPrice } from '@/lib/utils';
import { heroCardTiles } from './storefront-card';

interface HeroNumberCardProps {
  card: StorefrontCard;
  /** Отключить парящую анимацию (например, в предпросмотре админки). */
  static?: boolean;
  className?: string;
}

/**
 * «Карточка номера» в герое главной — белая плашка с номером, тарифом,
 * пакетами и QR-блоком. Данные приходят из админки (раздел «Витрина»);
 * тот же компонент используется там как живой предпросмотр.
 */
export function HeroNumberCard({ card, static: isStatic = false, className }: HeroNumberCardProps) {
  const reduceMotion = useReducedMotion();
  const animate = isStatic || reduceMotion ? undefined : { y: [0, -9, 0] };
  const floatTransition =
    isStatic || reduceMotion
      ? undefined
      : { duration: 7, repeat: Infinity, ease: 'easeInOut' as const };

  const showTariff = card.tariffName.trim() !== '' || card.tariffPrice !== null;

  return (
    <div className={cn('relative mx-auto w-full max-w-[440px]', className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-4 bottom-2 -z-10 h-24 rounded-full bg-brand-300/30 blur-2xl"
      />
      <motion.div
        animate={animate}
        transition={floatTransition}
        className="relative rounded-xl border-[1.5px] border-line bg-surface p-5 shadow-lift sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent-deeper px-3 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-white">
            <Nfc className="size-3.5" aria-hidden />
            eSIM
          </span>
          {card.socialUnlimited ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-pill border-[1.5px] border-accent-tint-border bg-good-tint px-2.5 py-1 text-[12px] font-extrabold text-accent-deeper"
              aria-label="Безлимит на соцсети"
              title="Безлимит на соцсети"
            >
              <MessageCircle className="size-4" aria-hidden />
              ∞
            </span>
          ) : null}
        </div>

        <p className="mt-5 text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
          Ваш номер МегаФона
        </p>
        <p className="mt-1 whitespace-nowrap text-[clamp(26px,5vw,32px)] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums">
          {card.number || '—'}
        </p>

        {showTariff ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-md border-[1.5px] border-line bg-canvas px-3 py-2">
            <span className="min-w-0 truncate text-[13.5px] font-bold text-ink">
              {card.tariffName.trim() !== '' ? card.tariffName : 'Тариф'}
            </span>
            {card.tariffPrice !== null ? (
              <span className="shrink-0 text-[13.5px] font-extrabold text-ink tabular-nums">
                {formatPrice(card.tariffPrice)}
                <span className="ml-0.5 text-[11.5px] font-semibold text-ink-muted">/мес</span>
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 grid grid-cols-3 overflow-hidden rounded-md border-[1.5px] border-line bg-canvas divide-x divide-line">
          {heroCardTiles(card).map((tile) => (
            <div key={tile.label} className="px-2 py-2.5 text-center">
              <p className="text-[17px] font-extrabold leading-none text-ink">{tile.value}</p>
              <p className="mt-1 text-[12px] font-semibold text-ink-muted">{tile.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-3.5 flex items-center gap-3 rounded-md border-[1.5px] border-accent-tint-border bg-[linear-gradient(160deg,var(--color-accent-tint),#FFFFFF_80%)] p-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-accent-deeper shadow-soft">
            <QrCode className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ink">QR-код придёт на e-mail</p>
            <p className="mt-0.5 text-[12.5px] font-semibold text-ink-muted">
              Или заберите SIM в салоне
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={isStatic || reduceMotion ? undefined : { y: [0, 7, 0] }}
        transition={
          isStatic || reduceMotion ? undefined : { duration: 8, repeat: Infinity, ease: 'easeInOut' }
        }
        className="absolute -bottom-5 -right-2 hidden items-center gap-2 rounded-pill border-[1.5px] border-line bg-surface py-2 pl-2 pr-4 shadow-lift sm:flex"
      >
        <span className="grid size-8 place-items-center rounded-full bg-good-tint text-good">
          <Store className="size-4" aria-hidden />
        </span>
        <span className="text-[13px] font-bold text-ink">Салон МегаФона</span>
      </motion.div>
    </div>
  );
}
