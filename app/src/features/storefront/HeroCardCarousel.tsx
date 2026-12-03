import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { StorefrontCard } from '@/types';
import { cn } from '@/lib/utils';
import { HeroNumberCard } from './HeroNumberCard';
import { DEFAULT_STOREFRONT_CARDS } from './storefront-card';

interface HeroCardCarouselProps {
  cards: readonly StorefrontCard[];
  className?: string;
}

/** Положение «наложенных» карточек: спереди и две сзади (левее и ниже). */
const BACK_LEVELS = [
  { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
  { x: -22, y: 18, scale: 0.94, rotate: -1.6, opacity: 0.92 },
  { x: -44, y: 36, scale: 0.88, rotate: -3.2, opacity: 0.72 },
] as const;

/**
 * Карусель карточек на главной: три карточки лежат стопкой (у задних виден
 * левый край и нижний угол). Стрелки листают; верхняя улетает вправо с
 * исчезновением, а карточка из-под неё увеличивается и встаёт на место.
 *
 * Задние слои рисуются как декор текущего индекса, верхняя карточка живёт в
 * AnimatePresence — поэтому exit-анимация не конфликтует с задними слоями.
 */
export function HeroCardCarousel({ cards, className }: HeroCardCarouselProps) {
  const reduceMotion = useReducedMotion();
  const active = cards.filter((card) => card.active);
  const list = active.length > 0 ? active : DEFAULT_STOREFRONT_CARDS;
  const total = list.length;

  const [index, setIndex] = useState(0);

  // Список мог измениться (админ удалил/скрыл карточку) — не выходим за границы.
  useEffect(() => {
    setIndex((current) => (total === 0 ? 0 : current % total));
  }, [total]);

  const front = list[index % total] as StorefrontCard;
  const back1 = list[(index + 1) % total] as StorefrontCard;
  const back2 = list[(index + 2) % total] as StorefrontCard;

  const go = (direction: 1 | -1) => {
    setIndex((current) => (current + direction + total) % total);
  };

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 250, damping: 28, mass: 0.9 };

  return (
    <div className={cn('relative mx-auto w-full max-w-[440px] pl-10', className)}>
      <div className="relative grid">
        {/* Задние карточки: только левый край и нижний угол. */}
        {[
          { card: back2, level: BACK_LEVELS[2], z: 10 },
          { card: back1, level: BACK_LEVELS[1], z: 20 },
        ].map(({ card, level, z }) => (
          <div
            key={`back-${z}`}
            aria-hidden
            className="pointer-events-none [grid-area:1/1]"
            style={{
              zIndex: z,
              transform: `translate(${level.x}px, ${level.y}px) scale(${level.scale}) rotate(${level.rotate}deg)`,
              opacity: level.opacity,
            }}
          >
            <HeroNumberCard card={card} static />
          </div>
        ))}

        {/* Верхняя карточка: улетает вправо, новая приходит из глубины стопки. */}
        <div className="relative z-30 [grid-area:1/1]">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={front.id}
              initial={
                reduceMotion
                  ? false
                  : { x: BACK_LEVELS[1].x, y: BACK_LEVELS[1].y, scale: BACK_LEVELS[1].scale, opacity: 0.9 }
              }
              animate={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      x: 280,
                      y: -12,
                      rotate: 8,
                      scale: 0.96,
                      opacity: 0,
                      zIndex: 40,
                      transition: { duration: 0.45, ease: [0.4, 0, 1, 1] },
                    }
              }
              transition={spring}
            >
              <HeroNumberCard card={front} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-center gap-3 pl-0">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Предыдущая карточка"
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-line-strong bg-surface text-ink transition-colors hover:border-accent hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ChevronLeft className="size-5" strokeWidth={2.4} aria-hidden />
        </button>
        <span className="min-w-16 text-center text-[13px] font-bold text-ink-muted tabular-nums">
          {(index % total) + 1} / {total}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Следующая карточка"
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-line-strong bg-surface text-ink transition-colors hover:border-accent hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ChevronRight className="size-5" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
    </div>
  );
}
