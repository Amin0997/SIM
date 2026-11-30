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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCart } from '@/features/cart/useCart';
import { useAppSelector } from '@/app/hooks';
import { formatPrice, cn } from '@/lib/utils';
import {
  formatGb,
  formatMinutes,
  recommendTariff,
  tariffInternet,
  tariffMinutes,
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
        'flex min-h-[92px] items-start gap-3 rounded-xl border-2 p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-200',
        'hover:-translate-y-0.5 hover:shadow-soft active:scale-[0.99] motion-reduce:transform-none',
        selected
          ? 'border-brand-500 bg-brand-50/80 shadow-soft'
          : 'border-line bg-surface hover:border-brand-300',
      )}
    >
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-xl transition-colors',
          selected ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-600',
        )}
      >
        <Icon className="size-4.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-ink">{option.title}</span>
          {selected ? <Check className="size-4 shrink-0 text-brand-600" aria-hidden /> : null}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
          {option.description}
        </span>
      </span>
    </button>
  );
}

interface TariffQuizProps {
  tariffs: Tariff[];
}

/** Подбор тарифа за три вопроса: цель, гигабайты, минуты → рекомендация. */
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
      <Card className="overflow-hidden p-0">
        <div className="border-b border-line bg-canvas/50 px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
                <Sparkles className="size-3.5" aria-hidden />
                Подбор тарифа
              </p>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Подберём тариф за три вопроса
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Ответьте на три простых вопроса — покажем подходящий тариф МегаФона.
              </p>
            </div>
            <Badge variant="secondary">~30 секунд</Badge>
          </div>
          <ol className="mt-5 grid grid-cols-3 gap-2">
            {STEP_LABELS.map((label, index) => (
              <li key={label} className="flex flex-col gap-1.5">
                <span
                  className={cn(
                    'h-1.5 rounded-pill transition-colors',
                    index <= (result ? 2 : step) ? 'bg-brand-500' : 'bg-line',
                  )}
                />
                <span
                  className={cn(
                    'text-[11px] font-semibold',
                    index === (result ? 2 : step) ? 'text-brand-700' : 'text-ink-muted',
                  )}
                >
                  {index + 1}. {label}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="px-5 py-6 sm:px-7">
          {result ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="gap-1">
                  <Sparkles className="size-3" aria-hidden />
                  Рекомендуем
                </Badge>
                <span className="text-xs text-ink-muted">по вашим ответам</span>
              </div>
              <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-ink">{result.name}</h3>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-ink tabular-nums">
                      {formatPrice(result.price)}
                    </span>
                    <span className="text-xs text-ink-muted">/ месяц</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{result.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
                      <Wifi className="size-3.5" aria-hidden />
                      {formatGb(tariffInternet(result))}
                    </li>
                    <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
                      <Phone className="size-3.5" aria-hidden />
                      {formatMinutes(tariffMinutes(result))}
                    </li>
                    <li className="inline-flex items-center gap-1.5 rounded-pill bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
                      {result.formats.join(' / ')}
                    </li>
                  </ul>
                </div>
                <div className="flex flex-col justify-center gap-2">
                  {resultInCart ? (
                    <Button variant="secondary" onClick={cart.openCart}>
                      <Check className="size-4" aria-hidden />
                      Уже в корзине — открыть
                    </Button>
                  ) : (
                    <Button onClick={() => cart.addTariff(result)}>
                      Добавить в корзину
                    </Button>
                  )}
                  <Button variant="outline" onClick={reset}>
                    <RotateCcw className="size-4" aria-hidden />
                    Подобрать заново
                  </Button>
                  <p className="text-center text-[11px] leading-relaxed text-ink-muted">
                    Тариф подключится к номеру, который вы выбрали на шаге 1.
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={reduce ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -18 }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  <p className="text-sm font-bold text-ink">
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
            </>
          )}
        </div>

        {!result ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-5 py-4 sm:px-7">
            <Button variant="ghost" onClick={back} disabled={step === 0}>
              <ArrowLeft className="size-4" aria-hidden />
              Назад
            </Button>
            <div className="flex items-center gap-3">
              <span className="text-xs text-ink-muted">Шаг {step + 1} из 3</span>
              <Button onClick={next} disabled={!currentAnswer}>
                {step === 2 ? 'Показать рекомендацию' : 'Далее'}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>
    </section>
  );
}
