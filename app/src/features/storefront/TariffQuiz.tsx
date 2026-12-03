import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Database,
  Gauge,
  Infinity as InfinityIcon,
  Phone,
  PhoneCall,
  RotateCcw,
  Sparkles,
  TabletSmartphone,
  Wifi,
} from 'lucide-react';
import type { Tariff } from '@/types';
import { Button } from '@/components/ui/button';
import { useCart } from '@/features/cart/useCart';
import { useAppSelector } from '@/app/hooks';
import { formatPrice, cn } from '@/lib/utils';
import {
  formatGb,
  formatMinutes,
  formatSms,
  recommendTariff,
  tariffInternet,
  tariffMinutes,
  tariffSms,
  type QuizAnswers,
  type QuizGb,
  type QuizMinutes,
  type TariffUse,
} from '@/features/storefront/tariff-utils';
import { EASE } from '@/components/site/motion';

interface Option<T> {
  value: T;
  title: string;
  description: string;
  icon: LucideIcon;
}

const PURPOSE_OPTIONS: readonly Option<TariffUse>[] = [
  {
    value: 'calls',
    title: 'Звонки и сообщения',
    description: 'Много разговариваю, интернет — для мессенджеров и карт',
    icon: PhoneCall,
  },
  {
    value: 'internet',
    title: 'Интернет и соцсети',
    description: 'Смотрю видео, работаю в сети, общаюсь в мессенджерах',
    icon: Wifi,
  },
  {
    value: 'devices',
    title: 'Для устройства',
    description: 'Роутер, планшет или номер для ребёнка',
    icon: TabletSmartphone,
  },
];

const GB_OPTIONS: readonly Option<QuizGb>[] = [
  { value: 'low', title: 'До 15 ГБ', description: 'Хватает на мессенджеры и музыку', icon: Database },
  { value: 'mid', title: '15–40 ГБ', description: 'Соцсети и немного видео', icon: Wifi },
  { value: 'high', title: 'Больше 40 ГБ', description: 'Видео, работа и раздача', icon: Gauge },
  { value: 'any', title: 'Не важно', description: 'Главное — выгодная цена', icon: InfinityIcon },
];

const MINUTES_OPTIONS: readonly Option<QuizMinutes>[] = [
  { value: 'low', title: 'До 400 минут', description: 'Короткие звонки время от времени', icon: Phone },
  { value: 'mid', title: '400–800 минут', description: 'Активные звонки по работе', icon: PhoneCall },
  { value: 'high', title: 'Больше 800 минут', description: 'Звоню много и часто', icon: Clock },
  { value: 'any', title: 'Безлимит', description: 'Не хочу считать минуты', icon: InfinityIcon },
];

const STEP_LABELS = ['Для чего', 'Сколько ГБ', 'Сколько минут'] as const;

/** Вариант ответа — `quiz-option` старого сайта: белая карточка 2px, при выборе — мятная. */
function OptionButton<T extends string>({
  option,
  selected,
  onSelect,
}: {
  option: Option<T>;
  selected: boolean;
  onSelect: (value: T) => void;
}) {
  const Icon = option.icon;
  return (
    <button
      type="button"
      onClick={() => onSelect(option.value)}
      aria-pressed={selected}
      className={cn(
        'flex min-h-[104px] flex-col items-start justify-center gap-2.5 rounded-lg border-2 bg-surface p-4 text-left text-[17px] font-bold text-ink transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out',
        'hover:-translate-y-0.5 hover:border-accent hover:shadow-soft motion-reduce:transform-none sm:min-h-[112px]',
        selected
          ? 'border-accent bg-accent-tint shadow-[0_0_0_4px_rgba(0,185,86,0.14)]'
          : 'border-line-strong',
      )}
    >
      <span className="flex w-full items-center gap-2.5">
        <Icon
          className={cn('size-5 shrink-0', selected ? 'text-accent-deeper' : 'text-accent')}
          strokeWidth={2.2}
          aria-hidden
        />
        <span className="min-w-0 flex-1">{option.title}</span>
        {selected ? (
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-white">
            <Check className="size-3" strokeWidth={4} aria-hidden />
          </span>
        ) : null}
      </span>
      <span className="text-left text-sm font-semibold leading-snug text-ink-muted">
        {option.description}
      </span>
    </button>
  );
}

interface TariffQuizProps {
  tariffs: Tariff[];
}

/**
 * Подбор тарифа за три вопроса — «quiz-card» старого сайта:
 * тёмная левая колонка с зелёным радиальным свечением и белая правая с шагами.
 */
export function TariffQuiz({ tariffs }: TariffQuizProps) {
  const cart = useCart();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [purpose, setPurpose] = useState<TariffUse | null>(null);
  const [gb, setGb] = useState<QuizGb | null>(null);
  const [minutes, setMinutes] = useState<QuizMinutes | null>(null);
  const [result, setResult] = useState<Tariff | null>(null);

  const resultInCart = useAppSelector((state) =>
    state.cart.items.some((item) => item.kind === 'tariff' && item.id === result?.id),
  );

  const currentAnswer = step === 0 ? purpose : step === 1 ? gb : minutes;
  const activeIndex = result ? 2 : step;
  const progress = `${((activeIndex + 1) / 3) * 100}%`;

  const finish = () => {
    if (!purpose || !gb || !minutes) return;
    const answers: QuizAnswers = { purpose, gb, minutes };
    setResult(recommendTariff(tariffs, answers));
  };

  const next = () => {
    if (!currentAnswer) return;
    if (step === 2) finish();
    else setStep((value) => value + 1);
  };

  const back = () => {
    setStep((value) => Math.max(0, value - 1));
  };

  const reset = () => {
    setPurpose(null);
    setGb(null);
    setMinutes(null);
    setResult(null);
    setStep(0);
  };

  return (
    <section id="quiz" className="scroll-mt-24">
      <div className="grid overflow-hidden rounded-[36px] bg-ink text-mint-ink shadow-deep lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <aside className="bg-quiz-ink relative flex flex-col px-[clamp(24px,3.4vw,48px)] py-[clamp(28px,3.4vw,48px)] pb-2">
          <p className="mb-3 inline-flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.1em] text-mint-soft">
            <span aria-hidden className="h-1 w-[22px] rounded-[2px] bg-mint-soft" />
            Подбор тарифа
          </p>
          <h2 className="text-[clamp(28px,3vw,38px)] leading-[1.12] tracking-[-0.015em] text-mint-ink">
            Подберём тариф за три вопроса
          </h2>
          <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-[#D5E7DD]">
            Ответьте на три простых вопроса — покажем подходящий тариф МегаФона. Без анкет и звонков,
            примерно 30 секунд.
          </p>
          <ul className="mt-auto flex flex-wrap gap-2 pt-6">
            {['Только МегаФон', 'eSIM или салон', 'Подключим к номеру'].map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-pill bg-white/10 px-3 py-1.5 text-[13px] font-bold text-mint-ink"
              >
                <Check className="size-3.5 text-mint-soft" strokeWidth={3} aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex min-h-[420px] flex-col gap-5 bg-surface px-[clamp(22px,3vw,40px)] py-[clamp(22px,3vw,40px)] text-ink">
          <div className="flex items-center gap-4">
            <div className="h-2.5 flex-1 overflow-hidden rounded-md bg-accent-tint">
              <span
                className="block h-full rounded-md bg-accent transition-[width] duration-300"
                style={{ width: progress }}
              />
            </div>
            <span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-[0.06em] text-ink-muted">
              Шаг {activeIndex + 1} из 3
            </span>
          </div>

          <div className="flex-1">
            {result ? (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="grid gap-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-pill bg-good-tint px-3.5 py-1.5 text-[14.5px] font-extrabold text-good">
                    <Sparkles className="size-4" aria-hidden />
                    Рекомендуем
                  </span>
                  <span className="text-sm text-ink-muted">по вашим ответам</span>
                </div>
                <div className="grid gap-4 rounded-lg border-2 border-line-strong bg-canvas p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <h3 className="text-[22px] text-ink">{result.name}</h3>
                    <p className="mt-1 text-[15.5px] font-semibold text-ink-soft">
                      {formatGb(tariffInternet(result))} · {formatMinutes(tariffMinutes(result))} ·{' '}
                      {formatSms(tariffSms(result))} · соцсети{' '}
                      {result.packages.some((p) => p.socialUnlimited) ? 'безлимит' : 'по тарифу'}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{result.description}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <b className="block text-[30px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
                      {formatPrice(result.price)}
                    </b>
                    <span className="text-sm font-semibold text-ink-muted">/ месяц</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {resultInCart ? (
                    <Button variant="secondary" onClick={cart.openCart}>
                      <Check className="size-[18px]" aria-hidden />
                      Уже в корзине — открыть
                    </Button>
                  ) : (
                    <Button onClick={() => cart.addTariff(result)}>Добавить в корзину</Button>
                  )}
                  <Button variant="ghost" onClick={reset}>
                    <RotateCcw className="size-[18px]" aria-hidden />
                    Подобрать заново
                  </Button>
                </div>
                <p className="text-sm text-ink-muted">
                  Тариф подключится к номеру, который вы выбрали на шаге 1, — способ получения (eSIM
                  или салон) выберете при оформлении.
                </p>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={reduce ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -14 }}
                  transition={{ duration: 0.18, ease: EASE }}
                >
                  <p className="text-[clamp(22px,2.2vw,28px)] font-bold leading-snug text-ink">
                    {step === 0
                      ? 'Для чего вам нужен номер?'
                      : step === 1
                        ? 'Сколько гигабайтов в месяц нужно?'
                        : 'Сколько минут разговоров в месяц?'}
                  </p>
                  <div
                    className="mt-4 grid gap-3 sm:grid-cols-2"
                    role="group"
                    aria-label={`Вопрос ${step + 1} из 3`}
                  >
                    {step === 2 ? (
                      <span className="hidden" aria-hidden>
                        {STEP_LABELS[2]}
                      </span>
                    ) : null}
                    {step === 0
                      ? PURPOSE_OPTIONS.map((option) => (
                          <OptionButton
                            key={option.value}
                            option={option}
                            selected={purpose === option.value}
                            onSelect={setPurpose}
                          />
                        ))
                      : step === 1
                        ? GB_OPTIONS.map((option) => (
                            <OptionButton
                              key={option.value}
                              option={option}
                              selected={gb === option.value}
                              onSelect={setGb}
                            />
                          ))
                        : MINUTES_OPTIONS.map((option) => (
                            <OptionButton
                              key={option.value}
                              option={option}
                              selected={minutes === option.value}
                              onSelect={setMinutes}
                            />
                          ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {!result ? (
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-line pt-4">
              <Button variant="ghost" onClick={back} disabled={step === 0}>
                <ArrowLeft className="size-[18px]" aria-hidden />
                Назад
              </Button>
              <Button onClick={next} disabled={!currentAnswer}>
                {step === 2 ? 'Показать рекомендацию' : 'Далее'}
                <ArrowRight className="size-[18px]" aria-hidden />
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
