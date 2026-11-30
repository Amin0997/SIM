import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Clock,
  KeyRound,
  Nfc,
  QrCode,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { Section, SectionHeading } from '@/components/site/Section';
import { Reveal, StaggerList } from '@/components/site/motion';
import { CtaBanner } from '@/components/site/CtaBanner';
import { NumberFinder } from '@/features/storefront/NumberFinder';
import { GUARANTEES, HOW_STEPS } from '@/features/storefront/constants';
import { formatGb, formatMinutes, tariffInternet, tariffMinutes } from '@/features/storefront/tariff-utils';
import { useAppSelector } from '@/app/hooks';
import { selectPopularTariffs } from '@/features/tariffs/tariffsSlice';
import { cn, formatPrice } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

const HERO_POINTS = ['eSIM за 5 минут', 'Салоны МегаФона', 'Возврат 14 дней'] as const;

const STEP_ICONS: Record<string, LucideIcon> = {
  search: Search,
  sliders: SlidersHorizontal,
  key: KeyRound,
};

const GUARANTEE_ICONS: Record<string, LucideIcon> = {
  clock: Clock,
  store: Store,
  return: RotateCcw,
};

/** Декоративная «карточка номера» в герое — собрана из дизайн-системы, без картинок. */
function HeroVisual() {
  const reduce = useReducedMotion();
  const float = reduce
    ? undefined
    : { y: [0, -10, 0] };
  const floatTransition = reduce
    ? undefined
    : { duration: 7, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute inset-x-6 top-8 -z-10 h-[85%] rounded-[2rem] bg-brand-200/50 blur-2xl"
      />
      <motion.div
        animate={float}
        transition={floatTransition}
        className="relative rounded-card border border-line bg-surface/95 p-5 shadow-lift backdrop-blur sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-brand-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
            <Nfc className="size-3.5" aria-hidden />
            eSIM
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
            <Clock className="size-3.5 text-brand-600" aria-hidden />
            Активация за 5 минут
          </span>
        </div>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-ink-muted">
          Ваш номер МегаФона
        </p>
        <p className="mt-1 text-[1.6rem] font-extrabold tracking-tight text-ink tabular-nums sm:text-[1.9rem]">
          +7 999 777-77-77
        </p>

        <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-canvas/70 py-3 text-center">
          {[
            ['30 ГБ', 'интернет'],
            ['600', 'минут'],
            ['∞', 'соцсети'],
          ].map(([value, label]) => (
            <div key={label} className="px-2">
              <p className="text-base font-extrabold leading-none text-ink">{value}</p>
              <p className="mt-1 text-[10px] font-medium text-ink-muted">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-brand-600 shadow-soft">
            <QrCode className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink">QR-код придёт на e-mail</p>
            <p className="mt-0.5 text-[11px] text-ink-muted">Сканируйте — и звоните</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={float ? { y: [0, 8, 0] } : undefined}
        transition={reduce ? undefined : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-4 -right-2 hidden items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 shadow-lift sm:flex"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Store className="size-4" aria-hidden />
        </span>
        <span className="text-xs font-bold text-ink">Салон МегаФона</span>
      </motion.div>

      <div
        aria-hidden
        className="absolute -bottom-5 left-8 right-8 -z-10 h-10 rounded-full bg-brand-300/25 blur-xl"
      />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-line/60 bg-gradient-to-b from-brand-50/90 via-canvas to-canvas">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-12%] -z-10 size-[34rem] rounded-full bg-brand-200/50 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-32 -z-10 size-80 rounded-full bg-brand-300/25 blur-3xl"
      />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14 lg:px-8 lg:pb-20 lg:pt-20">
        <Reveal>
          <Badge
            variant="outline"
            className="gap-2 border-brand-200 bg-surface/80 px-3 py-1.5 text-ink-soft"
          >
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
            </span>
            МегаФон · eSIM или салон
          </Badge>
          <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.04] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
            Номер, который легко запомнить
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
            eSIM за 5 минут или SIM-карта в салоне МегаФона. Тариф подключите отдельным шагом — к
            уже выбранному номеру.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/numbers"
              className={cn(buttonVariants({ size: 'lg' }), 'w-full sm:w-auto')}
            >
              Выбрать номер
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Link
              to="/tariffs"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full sm:w-auto')}
            >
              Подобрать тариф
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5">
            {HERO_POINTS.map((point) => (
              <li
                key={point}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft sm:text-sm"
              >
                <span className="grid size-4 place-items-center rounded-full bg-brand-100 text-brand-700">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className="mx-auto w-full max-w-[440px] lg:justify-self-end">
          <HeroVisual />
        </Reveal>
      </div>
    </section>
  );
}

function StepsSection() {
  return (
    <Section id="steps" className="border-b border-line/60">
      <SectionHeading
        eyebrow="Как это работает"
        title="Три шага — и вы на связи"
        description="Сначала номер, потом тариф: так проще не запутаться. eSIM приходит на почту за 5 минут, пластиковую SIM-карту забираете в салоне МегаФона."
        action={
          <Link to="/how" className={cn(buttonVariants({ variant: 'outline' }))}>
            Подробнее
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <StaggerList className="mt-8 grid gap-4 md:grid-cols-3">
        {HOW_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step.icon] ?? Search;
          return (
            <Card key={step.number} className="flex h-full flex-col gap-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-2xl font-extrabold tracking-tight text-brand-100">
                  {step.number}
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">
                  {index + 1}. {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.text}</p>
              </div>
              <ul className="flex flex-col gap-1.5">
                {step.points.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-xs text-ink-soft">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                to={step.link.to}
                className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                {step.link.label}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Card>
          );
        })}
      </StaggerList>
    </Section>
  );
}

function TariffTeaser() {
  const tariffs = useAppSelector(selectPopularTariffs).slice(0, 3);

  return (
    <Section className="border-b border-line/60">
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12">
          <Reveal>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
              <span aria-hidden className="h-px w-6 bg-brand-400" />
              Шаг 2 — тариф
            </p>
            <h2 className="mt-3 text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Тариф — отдельный шаг
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Сначала номер: он остаётся с вами. Затем подберите тариф МегаФона — по пакетам или за
              три вопроса. Подключим к выбранному номеру.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to="/tariffs" className={buttonVariants({ size: 'lg' })}>
                Подобрать тариф
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to="/how" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
                Как подключить
              </Link>
            </div>
          </Reveal>

          <StaggerList className="flex flex-col gap-2">
            {tariffs.map((tariff) => (
              <Link
                key={tariff.id}
                to="/tariffs"
                className="group flex items-center justify-between gap-4 rounded-xl border border-line bg-canvas/50 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{tariff.name}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {formatGb(tariffInternet(tariff))} · {formatMinutes(tariffMinutes(tariff))}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-base font-extrabold text-ink tabular-nums">
                    {formatPrice(tariff.price)}
                  </p>
                  <p className="text-[11px] text-ink-muted">в месяц</p>
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 motion-reduce:transform-none"
                  aria-hidden
                />
              </Link>
            ))}
          </StaggerList>
        </div>
      </div>
    </Section>
  );
}

function GuaranteesSection() {
  return (
    <Section className="pb-4">
      <Reveal>
        <div className="flex flex-col gap-5">
          <SectionHeading
            eyebrow="Гарантии"
            title="Спокойно на каждом шаге"
            description="Официальное оформление у МегаФона, понятные условия и возврат, если что-то пошло не так."
          />
          <StaggerList className="grid gap-4 md:grid-cols-3">
            {GUARANTEES.map((item) => {
              const Icon = GUARANTEE_ICONS[item.icon] ?? Check;
              return (
                <Card key={item.title} className="flex h-full flex-col gap-3 p-5 sm:p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="text-base font-bold text-ink">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
                </Card>
              );
            })}
          </StaggerList>
        </div>
      </Reveal>
    </Section>
  );
}

export default function HomePage() {
  return (
    <div>
      <Hero />
      <NumberFinder />
      <StepsSection />
      <TariffTeaser />
      <GuaranteesSection />
      <Section className="pt-4">
        <CtaBanner
          title="Выберите номер — остальное сделаем за вас"
          description="Красивые номера МегаФона с подключением eSIM за 5 минут или выдачей в салоне. Тариф подберём отдельным шагом."
          primary={{ to: '/numbers', label: 'Выбрать номер' }}
          secondary={{ to: '/tariffs', label: 'Подобрать тариф' }}
        />
      </Section>
    </div>
  );
}
