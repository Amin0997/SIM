import { Children, type ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Общая кривая анимации сайта — мягкая, без «дёрганья» (как в старом CSS). */
export const EASE: [number, number, number, number] = [0.22, 0.8, 0.3, 1];

/** Длительность появления по умолчанию: коротко, 160–220 мс. */
export const REVEAL_DURATION = 0.2;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
}

/**
 * Появление секции при попадании во вьюпорт (короткое, 200 мс).
 * При `prefers-reduced-motion: reduce` рендерит статичный блок.
 */
export function Reveal({ children, className, delay = 0, y = 14, once = true }: RevealProps) {
  const reduce = useReducedMotion();

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.15, margin: '0px 0px -80px 0px' }}
      transition={{ duration: REVEAL_DURATION, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.035, delayChildren: 0.02 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE },
  },
};

interface StaggerListProps {
  children: ReactNode;
  className?: string;
  itemClassName?: string;
  once?: boolean;
}

/** Сетка/список с каскадным появлением элементов (короткие сдвиги, 180 мс). */
export function StaggerList({ children, className, itemClassName, once = true }: StaggerListProps) {
  const reduce = useReducedMotion();
  const items = Children.toArray(children);

  if (reduce) {
    return (
      <div className={className}>
        {items.map((child, index) => (
          <div key={index} className={itemClassName}>
            {child}
          </div>
        ))}
      </div>
    );
  }

  return (
    <motion.div
      className={cn(className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount: 0.05, margin: '0px 0px -40px 0px' }}
      variants={containerVariants}
    >
      {items.map((child, index) => (
        <motion.div key={index} className={itemClassName} variants={itemVariants}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}
