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
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to="/tariffs"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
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
        <StaggerList className="mt-8 grid gap-4 lg:grid-cols-3">
          {HOW_STEPS.map((step) => {
            const Icon = STEP_ICONS[step.icon] ?? Search;
            return (
              <Card key={step.number} className="relative flex h-full flex-col gap-4 p-5 sm:p-6">
                <span
                  aria-hidden
                  className="absolute right-5 top-4 text-4xl font-extrabold tracking-tight text-brand-100"
                >
                  {step.number}
                </span>
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.text}</p>
                </div>
                <ul className="flex flex-col gap-2">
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

      <Section className="border-y border-line/60 bg-surface/50">
        <SectionHeading
          eyebrow="Способы получения"
          title="Два способа получить номер"
          description="Курьеров и почты нет: eSIM приходит на e-mail, пластиковая SIM-карта ждёт вас в салоне МегаФона."
        />
        <StaggerList className="mt-8 grid gap-4 lg:grid-cols-2">
          {DELIVERY_OPTIONS.map((option) => {
            const Icon = option.value === 'eSIM' ? Nfc : Store;
            return (
              <Card
                key={option.value}
                className={cn(
                  'flex h-full flex-col gap-4 p-5 sm:p-6',
                  option.value === 'eSIM' && 'border-brand-300 shadow-lift',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-ink">{option.title}</h3>
                      <p className="mt-0.5 text-xs text-ink-muted">{option.subtitle}</p>
                    </div>
                  </div>
                  <Badge
                    variant={option.value === 'eSIM' ? 'secondary' : 'outline'}
                    className={option.value === 'eSIM' ? 'bg-brand-100 text-brand-800' : 'bg-surface'}
                  >
                    {option.value === 'eSIM' ? 'Быстрее всего' : 'Сегодня'}
                  </Badge>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {option.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-ink-soft">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Link
                    to={option.value === 'eSIM' ? '/tariffs' : '/numbers'}
                    className={cn(buttonVariants({ variant: 'outline' }))}
                  >
                    {option.value === 'eSIM' ? 'Подобрать тариф' : 'Выбрать номер'}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link
                    to="/faq"
                    className={cn(buttonVariants({ variant: 'ghost' }))}
                  >
                    Частые вопросы
                  </Link>
                </div>
              </Card>
            );
          })}
        </StaggerList>
        <Reveal delay={0.1}>
          <p className="mt-4 flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <Clock className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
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
        <StaggerList className="mt-8 grid gap-4 md:grid-cols-3">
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
        <Reveal delay={0.1}>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Возврат денег за активированную SIM-карту невозможен по закону «О связи», но мы поможем
            сменить тариф без потери номера. Возврат стоимости номера — если SIM не активирована.
            Остались вопросы? Позвоните на{' '}
            <a href={`tel:${CONTACT_PHONE_TEL}`} className="font-semibold text-brand-700 hover:underline">
              {CONTACT_PHONE_DISPLAY}
            </a>
            .
          </p>
        </Reveal>
      </Section>

      <Section className="pt-4">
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
