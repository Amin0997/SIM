import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  HelpCircle,
  Home,
  Phone,
  Smartphone,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
    <Section className="relative flex min-h-[72vh] items-center overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 size-[32rem] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl"
      />
      <Reveal className="mx-auto w-full max-w-3xl text-center">
        <p
          aria-hidden
          className="text-[5.5rem] font-extrabold leading-none tracking-tight text-brand-100 sm:text-[8rem]"
        >
          404
        </p>
        <span className="mt-2 inline-flex items-center gap-2 rounded-pill border border-brand-200 bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft">
          <Compass className="size-3.5 text-brand-600" aria-hidden />
          Страница не найдена
        </span>
        <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Кажется, этот номер не набран
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
          Такой страницы нет или она переехала. Вернитесь на главную или посмотрите номера
          МегаФона — там точно есть что выбрать.
        </p>

        <div className="mt-7 flex flex-col items-stretch justify-center gap-2 sm:flex-row">
          <Link to="/" className={cn(buttonVariants({ size: 'lg' }))}>
            <Home className="size-4" aria-hidden />
            На главную
          </Link>
          <Link
            to="/numbers"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            К номерам
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-10 grid gap-3 text-left sm:grid-cols-3">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link key={link.to} to={link.to} className="group">
                <Card className="flex h-full items-start gap-3 p-4 transition-[transform,box-shadow,border-color] duration-200 group-hover:-translate-y-0.5 group-hover:border-brand-300 group-hover:shadow-lift motion-reduce:transform-none">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      {link.label}
                      <ArrowRight
                        className="size-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 motion-reduce:transform-none"
                        aria-hidden
                      />
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                      {link.description}
                    </span>
                  </span>
                </Card>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 flex flex-wrap items-center justify-center gap-1.5 text-xs text-ink-muted">
          <Phone className="size-3.5 text-brand-600" aria-hidden />
          Не нашли нужное? Позвоните на{' '}
          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="font-semibold text-brand-700 hover:underline"
          >
            {CONTACT_PHONE_DISPLAY}
          </a>
        </p>
      </Reveal>
    </Section>
  );
}
