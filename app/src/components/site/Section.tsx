import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Reveal } from '@/components/site/motion';
import { cn } from '@/lib/utils';

interface SectionProps {
  id?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}

/**
 * Секция старого сайта: контейнер 1240px, вертикальный ритм
 * `clamp(56px, 7vw, 104px)`; `alt` — светло-зелёная полоса с границами.
 */
export function Section({ id, className, innerClassName, children }: SectionProps) {
  return (
    <section id={id} className={cn('py-[clamp(56px,7vw,104px)]', className)}>
      <div className={cn('mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10', innerClassName)}>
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
  light?: boolean;
}

/** Заголовок секции: kicker с полоской, крупный h2 (30–44px) и лид. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  titleLevel = 'h2',
  className,
  light = false,
}: SectionHeadingProps) {
  const Heading = titleLevel;
  return (
    <Reveal
      className={cn(
        'mb-[clamp(28px,3.4vw,44px)] flex flex-col gap-5',
        align === 'center' && 'items-center text-center',
        action && 'sm:flex-row sm:items-end sm:justify-between',
        !action && 'max-w-[760px]',
        className,
      )}
    >
      <div className={cn('flex flex-col', align === 'center' && 'items-center')}>
        {eyebrow ? (
          <p
            className={cn(
              'mb-3 inline-flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.1em]',
              light ? 'text-mint-soft' : 'text-accent-dark',
            )}
          >
            <span
              aria-hidden
              className={cn('h-1 w-[22px] rounded-[2px]', light ? 'bg-mint-soft' : 'bg-accent')}
            />
            {eyebrow}
          </p>
        ) : null}
        <Heading
          className={cn(
            titleLevel === 'h2'
              ? 'text-[clamp(30px,3.6vw,44px)] font-extrabold leading-[1.1] tracking-[-0.015em]'
              : 'text-[clamp(32px,4.4vw,52px)]',
            light ? 'text-mint-ink' : 'text-ink',
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p
            className={cn(
              'mt-3.5 max-w-[62ch] text-pretty text-[clamp(17px,1.5vw,19px)] leading-[1.55]',
              light ? 'text-[#D5E7DD]' : 'text-ink-soft',
              align === 'center' && 'mx-auto',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </Reveal>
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

/**
 * Компактный герой внутренних страниц (старый `.page-hero`):
 * радиальные градиенты, крупный h1, badges-плашки, нижняя граница.
 */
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
    <section className="bg-page-hero-mint relative isolate overflow-hidden border-b border-line">
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-[clamp(26px,3.4vw,44px)] pt-[clamp(30px,4vw,56px)] sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-[820px]">
            <p className="mb-3 inline-flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.1em] text-accent-dark">
              <span aria-hidden className="h-1 w-[22px] rounded-[2px] bg-accent" />
              {eyebrow}
            </p>
            <h1 className="max-w-[22ch] text-balance text-[clamp(29px,8.2vw,40px)] font-extrabold leading-[1.06] tracking-[-0.02em] text-ink md:text-[clamp(32px,4.4vw,52px)]">
              {title}
            </h1>
            <p className="mt-3.5 max-w-[62ch] text-pretty text-[clamp(17px,1.5vw,19px)] leading-[1.55] text-ink-soft">
              {description}
            </p>
            {badges && badges.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {badges.map((badge) => (
                  <li
                    key={badge}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border-[1.5px] border-line-strong bg-surface px-3 py-[5px] text-[13.5px] font-bold text-ink-soft"
                  >
                    <Check className="size-4 text-accent-dark" strokeWidth={3} aria-hidden />
                    {badge}
                  </li>
                ))}
              </ul>
            ) : null}
            {actions ? (
              <div className="mt-[22px] flex flex-wrap items-center gap-3">{actions}</div>
            ) : null}
          </Reveal>
          {aside ? (
            <Reveal delay={0.06} className="w-full max-w-md lg:w-auto">
              {aside}
            </Reveal>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
