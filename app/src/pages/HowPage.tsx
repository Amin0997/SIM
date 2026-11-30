import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  KeyRound,
  Nfc,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { PageHero, Section, SectionHeading } from '@/components/site/Section';
import { CtaBanner } from '@/components/site/CtaBanner';
import { Reveal, StaggerList } from '@/components/site/motion';
import { DELIVERY_OPTIONS, GUARANTEES, HOW_STEPS } from '@/features/storefront/constants';
import { cn } from '@/lib/utils';
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL } from '@/lib/constants';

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

export default function HowPage() {
  return (
    <div>
      <PageHero
        eyebrow="Как это работает"
        title="Три шага — и вы на связи"
        description="Сначала номер, потом тариф — так проще не запутаться. eSIM приходит на почту за 5 минут, пластиковую SIM-карту забираете в салоне МегаФона по паспорту."
        badges={['eSIM за 5 минут', 'Салоны МегаФона', 'Возврат 14 дней']}
        actions={
          <>
            <Link to="/numbers" className={cn(buttonVariants({ size: 'lg' }))}>
              Выбрать номер
              <ArrowRight className="size-[18px]" aria-hidden />
            </Link>
            <Link to="/tariffs" className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}>
              Подобрать тариф
            </Link>
          </>
        }
      />

      <Section>
        <SectionHeading
          eyebrow="Порядок действий"
          title="От цифр до первого звонка"
          description="Никаких звонков роботам и поездок без брони. Всё, что нужно — телефон и пара минут."
        />
        <StaggerList className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {HOW_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step.icon] ?? Search;
            return (
              <div
                key={step.number}
                className="relative flex h-full flex-col rounded-xl border-[1.5px] border-line bg-surface px-[26px] pb-[30px] pt-[26px] shadow-soft transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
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
                      <span aria-hidden className="mt-[0.55em] size-2 shrink-0 rounded-full bg-accent" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link to={step.link.to} className="link-arrow mt-auto pt-3 text-[15px]">
                  {step.link.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            );
          })}
        </StaggerList>
      </Section>

      <Section className="border-y border-line bg-canvas-alt">
        <SectionHeading
          eyebrow="Способы получения"
          title="Два способа получить номер"
          description="Курьеров и почты нет: eSIM приходит на e-mail, пластиковая SIM-карта ждёт вас в салоне МегаФона."
        />
        <StaggerList className="grid gap-5 lg:grid-cols-2">
          {DELIVERY_OPTIONS.map((option) => {
            const Icon = option.value === 'eSIM' ? Nfc : Store;
            const isEsim = option.value === 'eSIM';
            return (
              <div
                key={option.value}
                className={cn(
                  'flex h-full flex-col gap-4 overflow-hidden rounded-xl border-[1.5px] border-line p-[clamp(22px,2.8vw,34px)] shadow-soft transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none',
                  isEsim ? 'bg-delivery-esim' : 'bg-delivery-salon',
                )}
              >
                <div className="flex flex-wrap items-start gap-3.5">
                  <span
                    className={cn(
                      'grid size-[58px] shrink-0 place-items-center rounded-[18px] border-[1.5px]',
                      isEsim
                        ? 'border-accent-tint-border bg-accent-tint text-accent-deeper'
                        : 'border-[#D9C9E8] bg-secondary-tint text-secondary',
                    )}
                  >
                    <Icon className="size-7" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[25px] leading-tight text-ink">{option.title}</h3>
                    <p className="mt-0.5 text-base font-semibold text-ink-muted">{option.subtitle}</p>
                  </div>
                  <span
                    className={cn(
                      'rounded-pill px-3 py-1.5 text-[12.5px] font-extrabold uppercase tracking-[0.05em]',
                      isEsim ? 'bg-accent text-white' : 'bg-secondary-tint text-secondary',
                    )}
                  >
                    {isEsim ? 'Быстрее всего' : 'Сегодня'}
                  </span>
                </div>
                <ul className="mb-auto flex flex-col gap-2.5 text-base text-ink-soft">
                  {option.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white',
                          isEsim ? 'bg-accent' : 'bg-secondary',
                        )}
                      >
                        <Check className="size-3" strokeWidth={4} aria-hidden />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    to={isEsim ? '/tariffs' : '/numbers'}
                    className={cn(buttonVariants({ variant: 'ghost' }))}
                  >
                    {isEsim ? 'Подобрать тариф' : 'Выбрать номер'}
                    <ArrowRight className="size-[18px]" aria-hidden />
                  </Link>
                  <Link to="/faq" className={cn(buttonVariants({ variant: 'ghost' }))}>
                    Частые вопросы
                  </Link>
                </div>
              </div>
            );
          })}
        </StaggerList>
        <Reveal delay={0.06}>
          <p className="mt-[18px] flex items-start gap-2.5 text-[14.5px] leading-relaxed text-ink-muted">
            <Clock className="mt-0.5 size-4 shrink-0 text-secondary" aria-hidden />
            Перенос своего номера к МегаФону — бесплатно и до 8 рабочих дней. Старый номер работает до
            момента переноса. Поддержка: {CONTACT_PHONE_DISPLAY}, ежедневно 8:00–22:00.
          </p>
        </Reveal>
      </Section>

      <Section>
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
                className="flex h-full flex-col gap-2.5 rounded-xl border-[1.5px] border-line bg-surface p-6 shadow-soft"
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
        <Reveal delay={0.06}>
          <p className="mt-4 flex gap-2.5 rounded-md bg-good-tint px-4 py-3.5 text-[14.5px] font-semibold leading-relaxed text-[#006633]">
            <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden />
            <span>
              Возврат денег за активированную SIM-карту невозможен по закону «О связи», но мы поможем
              сменить тариф без потери номера. Возврат стоимости номера — если SIM не активирована.
              Остались вопросы? Позвоните на{' '}
              <a href={`tel:${CONTACT_PHONE_TEL}`} className="inline-link-target font-bold underline underline-offset-4">
                {CONTACT_PHONE_DISPLAY}
              </a>
              .
            </span>
          </p>
        </Reveal>
      </Section>

      <Section className="pt-0">
        <CtaBanner
          title="Готовы выбрать номер?"
          description="Красивые номера МегаФона с подключением eSIM за 5 минут или выдачей в салоне. Тариф подберём следующим шагом."
          primary={{ to: '/numbers', label: 'Выбрать номер' }}
          secondary={{ to: '/faq', label: 'Задать вопрос' }}
        />
      </Section>
    </div>
  );
}
