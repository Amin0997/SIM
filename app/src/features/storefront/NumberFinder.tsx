import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, RotateCcw, Search, SearchX, X } from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/site/EmptyState';
import { Reveal, StaggerList } from '@/components/site/motion';
import { NumberCard } from '@/features/storefront/NumberCard';
import { NumberDetailSheet } from '@/features/storefront/NumberDetailSheet';
import { QUICK_DIGITS } from '@/features/storefront/constants';
import {
  normalizeDigits,
  numberMatchesQuery,
  numberMatchesSuffix,
} from '@/features/storefront/number-utils';
import { useActiveNumbers } from '@/api/hooks';
import { cn, formatNumber, pluralizeRu } from '@/lib/utils';

const EMPTY_OTP = ['', '', '', ''] as const;

/**
 * Блок подбора номера старого сайта («numpick»): белая карточка с мятным
 * радиальным бликом, OTP-поле последних цифр + поиск совпадений, быстрые чипы
 * и сетка номеров. Порядок номеров — исходный (как отдал сервер), без сортировки.
 */
export function NumberFinder() {
  const { items: numbers, isLoading, isError, refetch } = useActiveNumbers();
  const [otp, setOtp] = useState<string[]>([...EMPTY_OTP]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PhoneNumber | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const otpValue = otp.join('');
  const hasFilters = otpValue.length > 0 || query.length > 0;

  const filtered = useMemo(() => {
    return numbers.filter(
      (number) => numberMatchesSuffix(number, otpValue) && numberMatchesQuery(number, query),
    );
  }, [numbers, otpValue, query]);

  const visible = filtered.slice(0, 8);
  const count = filtered.length;

  const reset = () => {
    setOtp([...EMPTY_OTP]);
    setQuery('');
    otpRefs.current[0]?.focus();
  };

  const focusOtp = (index: number) => {
    otpRefs.current[Math.max(0, Math.min(3, index))]?.focus();
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (digits.length <= 1) {
      setOtp((prev) => {
        const next = [...prev];
        next[index] = digits;
        return next;
      });
      if (digits) focusOtp(index + 1);
      return;
    }

    const filled = digits.slice(0, 4).split('');
    setOtp((prev) => {
      const next = [...prev];
      filled.forEach((digit, offset) => {
        if (index + offset < 4) next[index + offset] = digit;
      });
      return next;
    });
    focusOtp(index + filled.length);
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (otp[index]) {
        setOtp((prev) => {
          const next = [...prev];
          next[index] = '';
          return next;
        });
      } else if (index > 0) {
        setOtp((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        focusOtp(index - 1);
      }
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      focusOtp(index - 1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      focusOtp(index + 1);
      event.preventDefault();
    }
  };

  const applyChip = (chip: string) => {
    setQuery(chip);
    setOtp([...EMPTY_OTP]);
  };

  const openDetails = (number: PhoneNumber) => {
    setSelected(number);
    setSheetOpen(true);
  };

  const catalogueLink = query.length > 0 ? `/numbers?digits=${query}` : '/numbers';

  return (
    <section id="finder" className="scroll-mt-24 py-[clamp(36px,4.2vw,64px)]">
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <Reveal>
          <div className="relative overflow-hidden rounded-xl border-[1.5px] border-line bg-surface p-[clamp(16px,3.4vw,46px)] shadow-lift">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-[120px] -top-[170px] size-[460px] rounded-full bg-[radial-gradient(circle,rgba(0,185,86,0.16),rgba(0,185,86,0)_68%)]"
            />
            <div className="relative z-10">
              <div className="mb-[clamp(20px,2.6vw,30px)] max-w-[820px]">
                <p className="mb-3 inline-flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.1em] text-accent-dark">
                  <span aria-hidden className="h-1 w-[22px] rounded-[2px] bg-accent" />
                  Шаг 1 — выбор номера
                </p>
                <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.1] tracking-[-0.015em] text-ink">
                  Номер по вашим последним цифрам
                </h2>
                <p className="mt-3 max-w-[62ch] text-[clamp(17px,1.5vw,19px)] leading-[1.55] text-ink-soft">
                  Введите до четырёх последних цифр — покажем номера, которые заканчиваются именно
                  так. Или найдите <b className="font-bold text-ink">любую комбинацию</b> внутри
                  номера: 777, 2025, 0101.
                </p>
              </div>

              <div className="grid gap-[clamp(16px,2.4vw,32px)] rounded-lg border-[1.5px] border-line bg-surface-2 p-[clamp(14px,2vw,22px)] lg:grid-cols-[1.02fr_0.98fr]">
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="text-[15px] font-extrabold text-ink">Последние 4 цифры</p>
                  {/*
                   * «Сбросить» — справа от OTP-ячеек в той же строке (просьба заказчика).
                   * Кнопка всегда занимает место (невидима без активного подбора), чтобы
                   * ширины ячеек не прыгали при вводе первой цифры.
                   */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(element) => {
                          otpRefs.current[index] = element;
                        }}
                        value={digit}
                        onChange={(event) => handleOtpChange(index, event.target.value)}
                        onKeyDown={(event) => handleOtpKeyDown(index, event)}
                        onFocus={(event) => event.target.select()}
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={4}
                        aria-label={`Цифра ${index + 1} из 4`}
                        className={cn(
                          'h-[50px] w-full min-w-0 flex-1 rounded-[13px] border-2 bg-surface text-center text-[21px] font-extrabold tabular-nums text-ink shadow-none sm:h-[62px] sm:max-w-[64px] sm:rounded-2xl sm:text-[26px]',
                          'transition-[border-color,background-color,box-shadow,color] duration-200 ease-out',
                          'focus:border-accent focus:bg-accent-tint focus:outline-none focus:shadow-[0_0_0_4px_rgba(0,185,86,0.14)]',
                          digit
                            ? 'border-accent bg-accent-tint text-accent-deeper'
                            : 'border-line-strong hover:border-[#AFCCBC]',
                        )}
                      />
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={reset}
                      data-testid="finder-reset"
                      aria-label="Сбросить подбор"
                      className={cn(
                        'shrink-0 self-center !min-h-[46px] !w-[46px] !px-0 sm:!min-h-11 sm:!w-auto sm:!px-3.5 sm:!text-[14.5px]',
                        !hasFilters && 'pointer-events-none invisible',
                      )}
                      aria-hidden={!hasFilters || undefined}
                      tabIndex={hasFilters ? 0 : -1}
                    >
                      <RotateCcw className="size-4" aria-hidden />
                      <span className="hidden sm:inline">Сбросить</span>
                    </Button>
                  </div>
                  <p className="text-sm leading-snug text-ink-muted">
                    Номер заканчивается на эти цифры
                  </p>
                </div>

                <div className="flex min-w-0 flex-col gap-2">
                  <Label htmlFor="finder-query">Совпадение цифр в номере</Label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden
                    />
                    <Input
                      id="finder-query"
                      value={query}
                      onChange={(event) => setQuery(normalizeDigits(event.target.value))}
                      placeholder="Например, 777 или 2025"
                      inputMode="numeric"
                      autoComplete="off"
                      className="h-[50px] min-h-[50px] pl-11 pr-12 text-base"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Очистить поиск по цифрам"
                        className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-pill bg-surface text-ink-muted transition-colors hover:bg-accent-tint hover:text-accent-deeper"
                      >
                        <X className="size-4" strokeWidth={2.5} />
                      </button>
                    ) : null}
                  </div>
                  <p className="text-sm leading-snug text-ink-muted">
                    До 6 цифр — ищем в любом месте номера
                  </p>
                </div>
              </div>

              <div className="mt-[clamp(16px,2vw,22px)] flex flex-wrap items-center gap-2">
                <span className="mr-0.5 text-[14.5px] font-bold text-ink-muted">Часто ищут:</span>
                {QUICK_DIGITS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => applyChip(chip)}
                    aria-pressed={query === chip}
                    className={cn(
                      'relative inline-flex min-h-11 items-center justify-center rounded-pill border-2 px-3.5 py-1.5 text-[15px] font-bold tabular-nums transition-[border-color,background-color,color,transform] duration-160',
                      'before:absolute before:-inset-x-0.5 before:-inset-y-0.5 before:content-[""]',
                      'hover:-translate-y-px hover:border-accent hover:bg-accent-tint hover:text-accent-deeper motion-reduce:transform-none',
                      query === chip
                        ? 'border-accent bg-accent-tint text-accent-deeper'
                        : 'border-line-strong bg-surface text-ink-soft',
                    )}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="mt-[clamp(18px,2.4vw,28px)] flex flex-wrap items-center justify-between gap-4">
                <h3 className="text-base font-bold text-ink-soft">
                  {hasFilters
                    ? `Найдено ${formatNumber(count)} ${pluralizeRu(count, ['номер', 'номера', 'номеров'])}`
                    : 'Номера, с которых легко начать'}
                </h3>
                <span className="inline-flex items-center gap-2 text-sm font-bold text-ink-muted">
                  <span aria-hidden className="size-2 rounded-full bg-accent" />
                  Совпадения будут подсвечены в номере
                </span>
              </div>

              {isLoading ? (
                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-[168px] w-full rounded-[18px]" />
                  ))}
                </div>
              ) : visible.length > 0 ? (
                <>
                  <StaggerList className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    {visible.map((number) => (
                      <NumberCard
                        key={number.id}
                        number={number}
                        highlightQuery={query}
                        onDetails={openDetails}
                      />
                    ))}
                  </StaggerList>
                  <div className="mt-[18px] flex flex-wrap items-center justify-center gap-3">
                    <Link to={catalogueLink} className="link-arrow">
                      Смотреть все номера
                      <ArrowRight className="size-[18px]" aria-hidden />
                    </Link>
                    {count > visible.length ? (
                      <span className="text-sm text-ink-muted">
                        Ещё {formatNumber(count - visible.length)}{' '}
                        {pluralizeRu(count - visible.length, ['номер', 'номера', 'номеров'])} в
                        каталоге
                      </span>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="mt-[18px]">
                  <EmptyState
                    icon={SearchX}
                    title={isError ? 'Не удалось загрузить номера' : 'Таких номеров пока нет'}
                    description={
                      isError
                        ? 'Похоже, сервер недоступен. Проверьте соединение и попробуйте ещё раз.'
                        : 'Попробуйте другую комбинацию цифр — например, 777 или 2025. Или сбросьте фильтры и посмотрите весь каталог.'
                    }
                    action={
                      <Button onClick={isError ? refetch : reset}>
                        <RotateCcw className="size-4" aria-hidden />
                        {isError ? 'Повторить загрузку' : 'Сбросить подбор'}
                      </Button>
                    }
                  />
                </div>
              )}

              <p className="mt-[18px] flex items-start gap-2.5 text-[14.5px] leading-relaxed text-ink-muted">
                <Check className="mt-0.5 size-4 shrink-0 text-accent-deeper" strokeWidth={3} aria-hidden />
                Любой номер можно получить как eSIM за 5 минут или забрать SIM-карту в салоне
                МегаФона — способ получения вы выбираете при оформлении.
              </p>
            </div>
          </div>
        </Reveal>
      </div>

      <NumberDetailSheet number={selected} open={sheetOpen} onOpenChange={setSheetOpen} />
    </section>
  );
}
