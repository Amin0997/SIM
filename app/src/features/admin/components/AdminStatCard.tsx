import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AdminStatCardProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: string;
  index?: number;
  className?: string;
}

/** Счётчик на «Обзоре»: иконка, подпись, крупное значение и пояснение. */
export function AdminStatCard({
  icon: Icon,
  label,
  value,
  hint,
  index = 0,
  className,
}: AdminStatCardProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.05, ease: 'easeOut' }}
    >
      <Card className={cn('flex items-start gap-3.5 p-4 sm:p-5', className)}>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
          <p className="mt-1 text-2xl font-extrabold leading-none tracking-tight text-ink tabular-nums">
            {value}
          </p>
          {hint ? <p className="mt-1.5 text-xs leading-snug text-ink-muted">{hint}</p> : null}
        </div>
      </Card>
    </motion.div>
  );
}
