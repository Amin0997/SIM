import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HelpCircle, Home, Phone, Smartphone, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Section } from '@/components/site/Section';
import { Reveal } from '@/components/site/motion';
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL } from '@/lib/constants';
import { cn } from '@/lib/utils';

const QUICK_LINKS: readonly { to: string; label: string; description: string; icon: LucideIcon }[] = [
  {
    to: '/numbers',
    label: 'Номера',
    description: 'Красивые и простые номера МегаФона',
    icon: Smartphone,
  },
  {
    to: '/tariffs',
    label: 'Тарифы',
    description: 'Подберите тариф к выбранному номеру',
    icon: Zap,
  },
  {
    to: '/faq',
    label: 'Вопросы',
    description: 'Ответы про eSIM, салоны и возврат',
    icon: HelpCircle,
  },
];

export default function NotFoundPage() {
  return (
    <Section className="bg-hero-mint relative flex min-h-[72vh] items-center overflow-hidden">
      <Reveal className="mx-auto w-full max-w-3xl text-center">
        <p
          aria-hidden
          className="text-[5.5rem] font-extrabold leading-none tracking-[-0.04em] text-accent sm:text-[8rem]"
        >
          404
        </p>
        <span className="mt-2 inline-flex min-h-8 items-center gap-2 rounded-pill border-[1.5px] border-line-strong bg-surface px-3 py-[5px] text-[13.5px] font-bold text-ink-soft shadow-soft">
          <Compass className="size-4 text-accent-dark" aria-hidden />
          Страница не найдена
        </span>
        <h1 className="mt-4 text-balance text-[clamp(30px,4.4vw,44px)] leading-[1.08] text-ink">
          Кажется, этот номер не набран
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-[clamp(17px,1.5vw,19px)] leading-[1.55] text-ink-soft">
          Такой страницы нет или она переехала. Вернитесь на главную или посмотрите номера
          МегаФона — там точно есть что выбрать.
        </p>

        <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link to="/" className={cn(buttonVariants({ size: 'lg' }))}>
            <Home className="size-[18px]" aria-hidden />
            На главную
          </Link>
          <Link to="/numbers" className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}>
            К номерам
            <ArrowRight className="size-[18px]" aria-hidden />
          </Link>
        </div>

        <div className="mt-10 grid gap-3.5 text-left sm:grid-cols-3">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="group flex h-full items-start gap-3 rounded-lg border-[1.5px] border-line bg-surface p-4 shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-line-strong hover:shadow-lift motion-reduce:transform-none"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[17px] font-extrabold text-ink">
                    {link.label}
                    <ArrowRight
                      className="size-4 text-ink-muted transition-transform duration-160 group-hover:translate-x-0.5 group-hover:text-accent-dark motion-reduce:transform-none"
                      aria-hidden
                    />
                  </span>
                  <span className="mt-1 block text-[13.5px] font-semibold leading-snug text-ink-muted">
                    {link.description}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 flex flex-wrap items-center justify-center gap-1.5 text-[14px] font-semibold text-ink-muted">
          <Phone className="size-4 text-accent-dark" aria-hidden />
          Не нашли нужное? Позвоните на{' '}
          <a href={`tel:${CONTACT_PHONE_TEL}`} className="prose-link inline-link-target">
            {CONTACT_PHONE_DISPLAY}
          </a>
        </p>
      </Reveal>
    </Section>
  );
}
