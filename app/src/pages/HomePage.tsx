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
import { buttonVariants } from '@/components/ui/button';
import { Section, SectionHeading } from '@/components/site/Section';
import { Reveal, StaggerList } from '@/components/site/motion';
import { CtaBanner } from '@/components/site/CtaBanner';
import { NumberFinder } from '@/features/storefront/NumberFinder';
import { PopularNumbersSection } from '@/features/storefront/PopularNumbersSection';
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

const STEP_ART: Record<string, string> = {
  search: 'bg-accent-tint',
  sliders: 'bg-good-tint',
  key: 'bg-secondary-tint',
};

const GUARANTEE_ICONS: Record<string, LucideIcon> = {
  clock: Clock,
  store: Store,
  return: RotateCcw,
};

/**
 * «Карточка номера» в герое — белая плашка старого сайта
 * с номером, пакетами и QR-блоком. Без картинок, только вёрстка и lucide.
 */
function HeroNumberCard() {
  const reduce = useReducedMotion();
  const float = reduce ? undefined : { y: [0, -9, 0] };
  const floatTransition = reduce
    ? undefined
    : { duration: 7, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-4 bottom-2 -z-10 h-24 rounded-full bg-brand-300/30 blur-2xl"
      />
      <motion.div
        animate={float}
        transition={floatTransition}
        className="relative rounded-xl border-[1.5px] border-line bg-surface p-5 shadow-lift sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent-deeper px-3 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-white">
            <Nfc className="size-3.5" aria-hidden />
            eSIM
          </span>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink-muted">
            <Clock className="size-4 text-accent-dark" aria-hidden />
            Активация за 5 минут
          </span>
        </div>

        <p className="mt-5 text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
          Ваш номер МегаФона
        </p>
        <p className="mt-1 whitespace-nowrap text-[clamp(26px,5vw,32px)] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums">
          +7 999 777-77-77
        </p>

        <div className="mt-4 grid grid-cols-3 overflow-hidden rounded-md border-[1.5px] border-line bg-canvas divide-x divide-line">
          {[
            ['30 ГБ', 'интернет'],
            ['600', 'минут'],
            ['∞', 'соцсети'],
          ].map(([value, label]) => (
            <div key={label} className="px-2 py-2.5 text-center">
              <p className="text-[17px] font-extrabold leading-none text-ink">{value}</p>
              <p className="mt-1 text-[12px] font-semibold text-ink-muted">{label}</p>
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
        animate={reduce ? undefined : { y: [0, 7, 0] }}
        transition={reduce ? undefined : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}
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

/** Герой главной страницы — как `hero` старого сайта: радиальные градиенты, blobs, крупный h1. */
function Hero() {
  return (
    <section className="bg-hero-mint relative isolate overflow-hidden pb-0">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-[140px] -top-[160px] -z-10 size-[420px] rounded-full bg-[radial-gradient(circle,#CFF3DF_0%,rgba(207,243,223,0)_70%)] blur-[2px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[120px] -left-[160px] -z-10 size-[360px] rounded-full bg-[radial-gradient(circle,#EDE4F5_0%,rgba(237,228,245,0)_70%)] blur-[2px]"
      />
      <div className="mx-auto grid w-full max-w-[1240px] gap-[clamp(24px,4vw,56px)] px-4 pb-[clamp(32px,5vw,64px)] pt-[clamp(28px,4vw,56px)] sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:px-10">
        <Reveal>
          <span className="mb-[22px] inline-flex items-center gap-2.5 rounded-pill border-[1.5px] border-line-strong bg-surface py-2 pl-3 pr-4 text-[15px] font-bold text-ink-soft shadow-soft">
            <span
              aria-hidden
              className="size-2.5 rounded-full bg-good shadow-[0_0_0_4px_var(--color-good-tint)]"
            />
            МегаФон · eSIM или салон
          </span>
          <h1 className="text-balance text-[clamp(40px,5.2vw,60px)] font-extrabold leading-[1.06] tracking-[-0.02em] text-ink">
            Номер, который легко{' '}
            <span className="marker relative z-0 whitespace-nowrap">
              запомнить
              <span
                aria-hidden
                className="absolute -left-1 -right-1 bottom-[0.06em] -z-10 h-[0.42em] -rotate-1 rounded-[40%_60%_55%_45%/60%_45%_55%_40%] bg-[linear-gradient(90deg,#8CF3B4,#A8F0C6)]"
              />
            </span>
          </h1>
          <p className="mt-[22px] max-w-[56ch] text-pretty text-[clamp(17px,1.55vw,20px)] leading-[1.55] text-ink-soft">
            eSIM за 5 минут или SIM-карта в салоне МегаФона. Тариф подключите отдельным шагом — к
            уже выбранному номеру.
          </p>
          <div className="mt-[30px] flex flex-wrap gap-3.5">
            <Link
              to="/numbers"
              className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'max-sm:w-full')}
            >
              Выбрать номер
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Link
              to="/tariffs"
              className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'max-sm:w-full')}
            >
              Подобрать тариф
            </Link>
          </div>
          <ul className="mt-[26px] flex flex-wrap gap-x-[22px] gap-y-2.5">
            {HERO_POINTS.map((point) => (
              <li
                key={point}
                className="inline-flex items-center gap-2 text-base font-bold text-ink-soft"
              >
                <span className="grid size-7 place-items-center rounded-full bg-good-tint text-good">
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.08}>
          <HeroNumberCard />
        </Reveal>
      </div>
    </section>
  );
}

/** «Три шага» — `step-card` старого сайта с номером-кружком и цветной арт-плашкой. */
function StepsSection() {
  return (
    <Section id="steps" className="border-y border-line bg-canvas">
      <SectionHeading
        eyebrow="Как это работает"
        title="Три шага — и вы на связи"
        description="Сначала номер, потом тариф: так проще не запутаться. eSIM приходит на почту за 5 минут, пластиковую SIM-карту забираете в салоне МегаФона."
        action={
          <Link to="/how" className={cn(buttonVariants({ variant: 'ghost' }))}>
            Подробнее
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <StaggerList className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {HOW_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step.icon] ?? Search;
          return (
            <div
              key={step.number}
              className="card-lift relative flex h-full flex-col rounded-xl border-[1.5px] border-line bg-surface px-[26px] pb-[30px] pt-[26px] shadow-soft hover:border-line-strong hover:shadow-lift"
            >
              <span className="absolute -top-4 left-[26px] grid size-11 place-items-center rounded-full bg-ink text-[19px] font-extrabold text-mint-ink shadow-[0_6px_14px_-6px_rgba(12,26,18,0.6)]">
                {index + 1}
              </span>
              <div
                className={cn(
                  'mt-[18px] mb-5 grid place-items-center rounded-lg p-2.5',
                  STEP_ART[step.icon] ?? 'bg-accent-tint',
                )}
              >
                <Icon
                  className={cn(
                    'size-16',
                    step.icon === 'key' ? 'text-secondary' : 'text-accent-deeper',
                  )}
                  strokeWidth={1.6}
                  aria-hidden
                />
              </div>
              <h3 className="mb-2 text-[23px] leading-snug text-ink">{step.title}</h3>
              <p className="text-[16.5px] leading-relaxed text-ink-soft">{step.text}</p>
              <ul className="mt-4 grid gap-2.5 border-t-[1.5px] border-dashed border-line pt-4">
                {step.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[15.5px] text-ink-soft">
                    <span
                      aria-hidden
                      className="mt-[0.55em] size-2 shrink-0 rounded-full bg-accent"
                    />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                to={step.link.to}
                className="link-arrow mt-auto pt-3 text-[15px]"
                aria-label={step.link.label}
              >
                {step.link.label}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          );
        })}
      </StaggerList>
    </Section>
  );
}

/** Тизер тарифов — `tariff-teaser` старого сайта: мятный радиальный блик, список тарифов. */
function TariffTeaser() {
  const tariffs = useAppSelector(selectPopularTariffs).slice(0, 3);

  return (
    <Section>
      <div className="bg-teaser-mint relative grid gap-[clamp(20px,3vw,44px)] overflow-hidden rounded-[32px] border-[1.5px] border-line-strong p-[clamp(24px,3.6vw,48px)] shadow-lift lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center">
        <Reveal>
          <p className="mb-3 inline-flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.1em] text-accent-dark">
            <span aria-hidden className="h-1 w-[22px] rounded-[2px] bg-accent" />
            Шаг 2 — тариф
          </p>
          <h2 className="max-w-[22ch] text-[clamp(30px,3.6vw,44px)] leading-[1.1] tracking-[-0.015em] text-ink">
            Тариф — отдельный шаг
          </h2>
          <p className="mt-3 max-w-[52ch] text-[clamp(17px,1.5vw,19px)] leading-[1.55] text-ink-soft">
            Сначала номер: он остаётся с вами. Затем подберите тариф МегаФона — по пакетам или за три
            вопроса. Подключим к выбранному номеру.
          </p>
          <div className="mt-[22px] flex flex-wrap gap-3">
            <Link to="/tariffs" className={buttonVariants({ size: 'lg' })}>
              Подобрать тариф
              <ArrowRight className="size-[18px]" aria-hidden />
            </Link>
            <Link to="/how" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
              Как подключить
            </Link>
          </div>
        </Reveal>

        <StaggerList className="flex flex-col gap-2.5">
          {tariffs.map((tariff) => (
            <Link
              key={tariff.id}
              to="/tariffs"
              className="group card-lift flex items-center justify-between gap-3 rounded-md border-[1.5px] border-line bg-surface p-4 hover:border-accent hover:shadow-soft"
            >
              <div className="min-w-0">
                <p className="truncate text-[16px] font-extrabold text-ink">{tariff.name}</p>
                <p className="mt-0.5 text-[13.5px] font-semibold text-ink-muted">
                  {formatGb(tariffInternet(tariff))} · {formatMinutes(tariffMinutes(tariff))}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[19px] font-extrabold leading-tight text-ink tabular-nums">
                  {formatPrice(tariff.price)}
                </p>
                <p className="text-[12.5px] font-semibold text-ink-muted">в месяц</p>
              </div>
              <ArrowRight
                className="size-[18px] shrink-0 text-ink-muted transition-transform duration-160 group-hover:translate-x-0.5 group-hover:text-accent-dark motion-reduce:transform-none"
                aria-hidden
              />
            </Link>
          ))}
        </StaggerList>
      </div>
    </Section>
  );
}

/** Гарантии — `guarantee-card` старого сайта. */
function GuaranteesSection() {
  return (
    <Section className="pt-0">
      <SectionHeading
        eyebrow="Гарантии"
        title="Спокойно на каждом шаге"
        description="Официальное оформление у МегаФона, понятные условия и возврат, если что-то пошло не так."
      />
      <StaggerList className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {GUARANTEES.map((item) => {
          const Icon = GUARANTEE_ICONS[item.icon] ?? Check;
          return (
            <div
              key={item.title}
              className="card-lift flex h-full flex-col gap-2.5 rounded-xl border-[1.5px] border-line bg-surface p-6 shadow-soft hover:border-line-strong hover:shadow-lift"
            >
              <span className="mb-1 grid size-[52px] place-items-center rounded-2xl border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="text-xl text-ink">{item.title}</h3>
              <p className="text-[15.5px] leading-relaxed text-ink-soft">{item.text}</p>
            </div>
          );
        })}
      </StaggerList>
      <Reveal delay={0.05}>
        <p className="mt-[18px] flex gap-2.5 rounded-md bg-good-tint px-4 py-3.5 text-[14.5px] font-semibold leading-relaxed text-[#006633]">
          <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden />
          Возврат стоимости номера — если SIM-карта не активирована. Активированный номер можно
          перевести на другой тариф без потери номера.
        </p>
      </Reveal>
    </Section>
  );
}

export default function HomePage() {
  return (
    <div>
      <Hero />
      <NumberFinder />
      <PopularNumbersSection />
      <StepsSection />
      <TariffTeaser />
      <GuaranteesSection />
      <Section className="pt-0">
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
