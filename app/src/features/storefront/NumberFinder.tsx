import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/site/EmptyState';
import { Reveal, StaggerList } from '@/components/site/motion';
import { NumberCard } from '@/features/storefront/NumberCard';
import { NumberDetailSheet } from '@/features/storefront/NumberDetailSheet';
import { QUICK_DIGITS } from '@/features/storefront/constants';
import {
  normalizeDigits,
  numberMatchesQuery,
  numberMatchesSuffix,
  sortNumbers,
} from '@/features/storefront/number-utils';
import { useAppSelector } from '@/app/hooks';
import { selectActiveNumbers } from '@/features/numbers/numbersSlice';
import { cn, formatNumber, pluralizeRu } from '@/lib/utils';

const EMPTY_OTP = ['', '', '', ''] as const;

/** Главный блок подбора номера: OTP-поле последних цифр + поиск совпадений. */
export function NumberFinder() {
  const numbers = useAppSelector(selectActiveNumbers);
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

  const sorted = useMemo(() => sortNumbers(filtered, 'popular'), [filtered]);
  const visible = sorted.slice(0, 8);
  const count = sorted.length;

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
    <section id="finder" className="scroll-mt-24 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-card border border-line bg-surface p-5 shadow-soft sm:p-7 lg:p-8">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-md">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
                  <span aria-hidden className="h-px w-6 bg-brand-400" />
                  Шаг 1 — выбор номера
                </p>
                <h2 className="mt-3 text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Номер по вашим последним цифрам
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                  Введите до четырёх последних цифр — покажем номера, которые заканчиваются именно
                  так. Или найдите любую комбинацию внутри номера: 777, 2025, 0101.
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-brand-700">
                  <SlidersHorizontal className="size-4" aria-hidden />
                  Совпадения подсвечиваем прямо в номере
                </div>
              </div>

              <div className="flex w-full max-w-xl flex-col gap-5">
                <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-ink-soft">
                      Последние 4 цифры
                    </legend>
                    <div className="flex gap-2">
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
                            'h-14 w-12 rounded-xl border-2 bg-canvas/70 text-center text-2xl font-extrabold text-ink tabular-nums caret-brand-500 transition-colors',
                            'focus:border-brand-400 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-500/30',
                            digit ? 'border-brand-300 bg-brand-50/70' : 'border-line-strong',
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">Номер заканчивается на эти цифры</p>
                  </fieldset>

                  <div className="min-w-0">
                    <Label htmlFor="finder-query" className="mb-2 block">
                      Совпадение цифр в номере
                    </Label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                        aria-hidden
                      />
                      <Input
                        id="finder-query"
                        value={query}
                        onChange={(event) => setQuery(normalizeDigits(event.target.value))}
                        placeholder="Например, 777 или 2025"
                        inputMode="numeric"
                        autoComplete="off"
                        className="h-12 pl-10 pr-10 text-base"
                      />
                      {query ? (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Очистить поиск по цифрам"
                          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
                        >
                          <X className="size-4" />
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">
                      До 6 цифр — ищем в любом месте номера
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-ink-muted">Часто ищут:</span>
                  {QUICK_DIGITS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => applyChip(chip)}
                      aria-pressed={query === chip}
                      className={cn(
                        'inline-flex h-11 min-w-11 items-center justify-center rounded-pill border px-4 text-sm font-semibold tabular-nums transition-colors',
                        query === chip
                          ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                          : 'border-line-strong bg-surface text-ink-soft hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800',
                      )}
                    >
                      {chip}
                    </button>
                  ))}
                  {hasFilters ? (
                    <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                      <RotateCcw className="size-3.5" aria-hidden />
                      Сбросить
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-ink">
            {hasFilters
              ? `Найдено ${formatNumber(count)} ${pluralizeRu(count, ['номер', 'номера', 'номеров'])}`
              : 'Номера, с которых легко начать'}
          </h3>
        </div>

        {visible.length > 0 ? (
          <>
            <StaggerList className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((number) => (
                <NumberCard
                  key={number.id}
                  number={number}
                  highlightQuery={query}
                  onDetails={openDetails}
                />
              ))}
            </StaggerList>
            <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
              <Link
                to={catalogueLink}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-brand-600 active:scale-[0.98]"
              >
                Смотреть все номера
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              {count > visible.length ? (
                <span className="text-xs text-ink-muted">
                  Ещё {formatNumber(count - visible.length)}{' '}
                  {pluralizeRu(count - visible.length, ['номер', 'номера', 'номеров'])} в каталоге
                </span>
              ) : null}
            </div>
          </>
        ) : (
          <EmptyState
            icon={SearchX}
            title="Таких номеров пока нет"
            description="Попробуйте другую комбинацию цифр — например, 777 или 2025. Или сбросьте фильтры и посмотрите весь каталог."
            action={
              <Button onClick={reset}>
                <RotateCcw className="size-4" aria-hidden />
                Сбросить подбор
              </Button>
            }
          />
        )}
      </div>

      <NumberDetailSheet number={selected} open={sheetOpen} onOpenChange={setSheetOpen} />
    </section>
  );
}

