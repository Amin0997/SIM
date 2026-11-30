import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { Tariff } from '@/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { EmptyState } from '@/components/site/EmptyState';
import { PageHero, Section, SectionHeading } from '@/components/site/Section';
import { CtaBanner } from '@/components/site/CtaBanner';
import { Reveal, StaggerList } from '@/components/site/motion';
import { SelectedNumberPanel } from '@/features/storefront/SelectedNumberPanel';
import { TariffCard } from '@/features/storefront/TariffCard';
import { TariffCompare } from '@/features/storefront/TariffCompare';
import { TariffDetailSheet } from '@/features/storefront/TariffDetailSheet';
import {
  DEFAULT_TARIFF_SORT,
  TARIFF_SORT_LABELS,
  TARIFF_SORT_OPTIONS,
  TARIFF_USE_FILTERS,
  sortTariffs,
  tariffUses,
  type TariffSort,
  type TariffUse,
} from '@/features/storefront/tariff-utils';
import { useActiveTariffs } from '@/api/hooks';
import { ServerUnavailable } from '@/components/site/ServerUnavailable';
import { cn, formatNumber, formatPrice, pluralizeRu } from '@/lib/utils';

const TariffQuiz = lazy(() =>
  import('@/features/storefront/TariffQuiz').then((module) => ({ default: module.TariffQuiz })),
);

function QuizSkeleton() {
  return (
    <div
      className="grid gap-4 rounded-[36px] border-[1.5px] border-line bg-surface p-5 sm:p-7"
      role="status"
      aria-label="Загрузка подбора тарифа"
    >
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-80 max-w-full" />
      <Skeleton className="h-4 w-full max-w-lg" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function TariffsPage() {
  const {
    items: activeTariffs,
    isLoading,
    isError,
    errorMessage,
    refetch,
    isFetching,
  } = useActiveTariffs();

  const priceMax = useMemo(() => {
    const max = activeTariffs.reduce((value, tariff) => Math.max(value, tariff.price), 0);
    return Math.max(500, Math.ceil(max / 100) * 100);
  }, [activeTariffs]);

  const [query, setQuery] = useState('');
  const [useFilter, setUseFilter] = useState<TariffUse | 'all'>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, priceMax]);
  const [sort, setSort] = useState<TariffSort>(DEFAULT_TARIFF_SORT);
  const [selected, setSelected] = useState<Tariff | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Цена появляется после загрузки тарифов: пока данных нет, верхняя граница 0 —
  // не считаем это фильтром и не «замораживаем» ползунок в узком диапазоне.
  const priceTouched = priceRange[0] !== 0 || priceRange[1] !== priceMax;

  useEffect(() => {
    setPriceRange((current) => {
      const untouched = current[0] === 0 && current[1] < priceMax;
      return untouched ? [0, priceMax] : current;
    });
  }, [priceMax]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const result = activeTariffs.filter((tariff) => {
      const matchesSearch =
        search.length === 0 ||
        tariff.name.toLowerCase().includes(search) ||
        tariff.description.toLowerCase().includes(search) ||
        tariff.packages.some((pack) => pack.title.toLowerCase().includes(search));
      const matchesUse = useFilter === 'all' || tariffUses(tariff).includes(useFilter);
      const matchesPrice = tariff.price >= priceRange[0] && tariff.price <= priceRange[1];
      return matchesSearch && matchesUse && matchesPrice;
    });
    return sortTariffs(result, sort);
  }, [activeTariffs, query, useFilter, priceRange, sort]);

  const hasFilters = query.length > 0 || useFilter !== 'all' || priceTouched;

  const resetFilters = () => {
    setQuery('');
    setUseFilter('all');
    setPriceRange([0, priceMax]);
    setSort(DEFAULT_TARIFF_SORT);
  };

  const openDetails = (tariff: Tariff) => {
    setSelected(tariff);
    setSheetOpen(true);
  };

  const scrollToQuiz = () => {
    const element = document.getElementById('quiz-section');
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const compareTariffs = useMemo(
    () => [...activeTariffs].sort((a, b) => a.price - b.price),
    [activeTariffs],
  );

  return (
    <div>
      <PageHero
        eyebrow="Шаг 2 — тариф"
        title="Тарифы МегаФона к вашему номеру"
        description="Сначала номер, потом тариф: так проще не запутаться. Выберите тариф из линейки МегаФона или ответьте на три вопроса — покажем подходящий."
        badges={['Подключение к выбранному номеру', 'eSIM или салон', 'Перенос номера бесплатно']}
        actions={
          <>
            <Button size="lg" onClick={scrollToQuiz}>
              Подобрать тариф
              <ArrowRight className="size-[18px]" aria-hidden />
            </Button>
            <Link to="/numbers" className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}>
              Выбрать номер
            </Link>
          </>
        }
      />

      <Section className="pt-6 pb-[clamp(40px,5vw,72px)] sm:pt-8">
        <Reveal>
          <SelectedNumberPanel />
        </Reveal>

        <div className="mt-8 sm:mt-10">
          <SectionHeading
            eyebrow="Линейка МегаФона"
            title="Все тарифы"
            description="Фильтруйте по задаче и цене. Подробности по каждому тарифу — в карточке."
            action={
              hasFilters ? (
                <Button
                  variant="ghost"
                  onClick={resetFilters}
                  className="max-sm:!min-h-11 max-sm:!px-4 max-sm:!text-[15px]"
                >
                  <X className="size-[18px]" aria-hidden />
                  Сбросить фильтры
                </Button>
              ) : null
            }
          />

          {/* Тулбар фильтров в старом каталоге — белая карточка с 1.5px рамкой. */}
          <Card className="rounded-lg p-4 sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <Label htmlFor="tariff-search" className="mb-2 block">
                  Поиск по тарифам
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted"
                    aria-hidden
                  />
                  <Input
                    id="tariff-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Например, безлимит или для планшета"
                    className="pl-11"
                  />
                </div>
              </div>
              <div className="w-full lg:w-60">
                <Label htmlFor="tariff-sort" className="mb-2 block">
                  Сортировка
                </Label>
                <Select value={sort} onValueChange={(value) => setSort(value as TariffSort)}>
                  <SelectTrigger id="tariff-sort">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TARIFF_SORT_OPTIONS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {TARIFF_SORT_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 grid gap-5 lg:grid-cols-[1.1fr_1.1fr] lg:items-end">
              <div>
                <Label className="mb-2 block">Для чего тариф</Label>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Тип тарифа">
                  {TARIFF_USE_FILTERS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setUseFilter(item.value)}
                      aria-pressed={useFilter === item.value}
                      className={cn(
                        'inline-flex min-h-11 items-center rounded-pill border-2 px-3.5 text-[15px] font-bold transition-[border-color,background-color,color] duration-160',
                        useFilter === item.value
                          ? 'border-ink bg-ink text-mint-ink'
                          : 'border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-ink',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="tariff-price">Цена в месяц</Label>
                  <span className="rounded-pill bg-accent-tint px-2.5 py-1 text-[15.5px] font-extrabold text-accent-dark tabular-nums">
                    {formatPrice(priceRange[0])} — {formatPrice(priceRange[1])}
                  </span>
                </div>
                <Slider
                  id="tariff-price"
                  className="mt-1"
                  min={0}
                  max={priceMax}
                  step={50}
                  value={priceRange}
                  onValueChange={(value) => setPriceRange([value[0] ?? 0, value[1] ?? priceMax])}
                  aria-label="Диапазон абонентской платы"
                />
              </div>
            </div>
          </Card>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p className="text-[16.5px] font-bold text-ink-soft">
              Найдено <b className="font-bold text-ink tabular-nums">{formatNumber(filtered.length)}</b>{' '}
              {pluralizeRu(filtered.length, ['тариф', 'тарифа', 'тарифов'])}
            </p>
            {hasFilters ? (
              <p className="text-[14px] font-semibold text-ink-muted">фильтры учтены</p>
            ) : null}
          </div>

          {isError ? (
            <ServerUnavailable
              className="mt-4"
              message={errorMessage ?? 'Не удалось загрузить тарифы.'}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          ) : isLoading ? (
            <div
              className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy="true"
              aria-label="Загрузка тарифов"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-72 w-full rounded-lg" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <StaggerList className="mt-4 grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((tariff) => (
                <TariffCard key={tariff.id} tariff={tariff} onDetails={openDetails} />
              ))}
            </StaggerList>
          ) : (
            <EmptyState
              className="mt-4"
              icon={SearchX}
              title="Тарифы не нашлись"
              description="Попробуйте изменить фильтры или сбросить их — в линейке есть тарифы от экономных до безлимитных."
              action={
                <Button onClick={resetFilters}>
                  <SlidersHorizontal className="size-[18px]" aria-hidden />
                  Сбросить фильтры
                </Button>
              }
            />
          )}
        </div>
      </Section>

      <Section id="quiz-section" className="scroll-mt-24 border-y border-line bg-canvas-alt">
        <SectionHeading
          eyebrow="Подбор за 30 секунд"
          title="Не знаете, какой тариф выбрать?"
          description="Ответьте на три простых вопроса — покажем один подходящий тариф. Без анкет и звонков."
          className="mb-6"
        />
        <Suspense fallback={<QuizSkeleton />}>
          <TariffQuiz tariffs={activeTariffs} />
        </Suspense>
      </Section>

      <Section id="compare">
        <SectionHeading
          eyebrow="Сравнение"
          title="Сравните тарифы по ключевым условиям"
          description="Цена, пакеты интернета и минут, безлимит на соцсети и дополнительные пакеты — всё в одной таблице. Способ получения — eSIM или салон — вы выбираете при оформлении."
        />
        <div className="mt-5">
          <TariffCompare tariffs={compareTariffs} />
        </div>
      </Section>

      <Section className="pt-0">
        <CtaBanner
          title="Тариф выбран — остался номер"
          description="Красивые номера МегаФона с eSIM за 5 минут или выдачей в салоне. Номер — основной шаг, тариф подключим к нему."
          primary={{ to: '/numbers', label: 'Выбрать номер' }}
          secondary={{ to: '/how', label: 'Как это работает' }}
        />
      </Section>

      <TariffDetailSheet tariff={selected} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
