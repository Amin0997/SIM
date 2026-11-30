import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface PlaceholderAction {
  to: string;
  label: string;
  variant?: 'primary' | 'outline' | 'secondary';
}

interface PagePlaceholderProps {
  eyebrow?: string;
  title: string;
  description: string;
  icon: LucideIcon;
  actions?: PlaceholderAction[];
  children?: ReactNode;
}

/**
 * Плейсхолдер раздела. Страницы-витрины будут заменены следующим агентом,
 * но каркас, шапка/футер, анимации и кнопки навигации уже работают.
 */
export function PagePlaceholder({
  eyebrow = 'MegaTon sim',
  title,
  description,
  icon: Icon,
  actions = [],
  children,
}: PagePlaceholderProps) {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 -z-10 size-[34rem] -translate-x-1/2 rounded-full bg-brand-200/45 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-40 -z-10 size-72 rounded-full bg-brand-300/30 blur-3xl"
      />
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          className="flex w-full max-w-3xl flex-col items-center"
        >
          <Badge variant="secondary" className="mb-5 gap-1.5 px-3 py-1">
            <Sparkles className="size-3.5" aria-hidden />
            {eyebrow}
          </Badge>
          <span className="mb-6 grid size-16 place-items-center rounded-2xl border border-brand-200 bg-surface text-brand-600 shadow-soft">
            <Icon className="size-8" strokeWidth={1.8} aria-hidden />
          </span>
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
            {description}
          </p>
          <Badge variant="outline" className="mt-6 gap-1.5 border-brand-200 bg-brand-50/70 px-3 py-1">
            Раздел в разработке
          </Badge>
          {actions.length > 0 ? (
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
              {actions.map((action, index) => (
                <Link
                  key={action.to + action.label}
                  to={action.to}
                  className={cn(
                    buttonVariants({ variant: action.variant ?? (index === 0 ? 'primary' : 'outline') }),
                  )}
                >
                  {action.label}
                  {index === 0 ? <ArrowRight className="size-4" aria-hidden /> : null}
                </Link>
              ))}
            </div>
          ) : null}
        </motion.div>

        {children ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.32, 0.72, 0, 1] }}
            className="mt-12 w-full max-w-3xl"
          >
            {children}
          </motion.div>
        ) : null}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="mt-12 grid w-full max-w-4xl gap-4 text-left sm:grid-cols-3"
        >
          {[
            'Только МегаФон',
            'eSIM за 5 минут',
            'SIM-карта в салоне',
          ].map((label) => (
            <Card key={label} className="p-5">
              <p className="text-sm font-semibold text-ink">{label}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Каркас раздела готов — содержание появится на следующем этапе.
              </p>
            </Card>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
