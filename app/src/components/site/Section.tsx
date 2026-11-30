import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Reveal } from '@/components/site/motion';
import { cn } from '@/lib/utils';

interface SectionProps {
  id?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}

/** Секция с единым контейнером и вертикальным ритмом. */
export function Section({ id, className, innerClassName, children }: SectionProps) {
  return (
    <section id={id} className={cn('py-14 sm:py-20', className)}>
      <div className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', innerClassName)}>
        {children}
      </div>
    </section>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  titleLevel?: 'h1' | 'h2';
  className?: string;
}

/** Заголовок секции: надзаголовок, крупный заголовок и описание. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  titleLevel = 'h2',
  className,
}: SectionHeadingProps) {
  const Heading = titleLevel;
  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        align === 'center' && 'items-center text-center',
        action && 'sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className={cn('flex flex-col gap-3', align === 'center' && 'items-center')}>
        {eyebrow ? (
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            <span aria-hidden className="h-px w-6 bg-brand-400" />
            {eyebrow}
          </p>
        ) : null}
        <Heading className="text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl lg:text-[2rem] lg:leading-[1.15]">
          {title}
        </Heading>
        {description ? (
          <p
            className={cn(
              'max-w-2xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base',
              align === 'center' && 'mx-auto',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  badges?: readonly string[];
  actions?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}

/** Внутренний герой страниц каталога (Номера, Тарифы, Как, Вопросы, Оформление). */
export function PageHero({
  eyebrow,
  title,
  description,
  badges,
  actions,
  aside,
  children,
}: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden border-b border-line/70 bg-gradient-to-b from-brand-50/90 via-canvas to-canvas">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] -z-10 size-[30rem] rounded-full bg-brand-200/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-24 -z-10 size-64 rounded-full bg-brand-300/20 blur-3xl"
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-3xl">
            <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
              {eyebrow}
            </Badge>
            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
              {description}
            </p>
            {badges && badges.length > 0 ? (
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                {badges.map((badge) => (
                  <li
                    key={badge}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft sm:text-sm"
                  >
                    <span className="grid size-4 place-items-center rounded-full bg-brand-100 text-brand-700">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {badge}
                  </li>
                ))}
              </ul>
            ) : null}
            {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
          </Reveal>
          {aside ? <Reveal delay={0.08} className="w-full max-w-md lg:w-auto">{aside}</Reveal> : null}
        </div>
        {children}
      </div>
    </section>
  );
}
