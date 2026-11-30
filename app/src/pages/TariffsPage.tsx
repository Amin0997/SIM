import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { SimFormat, Tariff } from '@/types';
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
  TARIFF_SORT_LABELS,
  TARIFF_USE_FILTERS,
  sortTariffs,
  tariffUses,
  type TariffSort,
  type TariffUse,
} from '@/features/storefront/tariff-utils';
import { FORMAT_FILTER_LABELS } from '@/features/storefront/constants';
import { useAppSelector } from '@/app/hooks';
import { selectActiveTariffs } from '@/features/tariffs/tariffsSlice';
import { cn, formatNumber, formatPrice, pluralizeRu } from '@/lib/utils';

const TariffQuiz = lazy(() =>
  import('@/features/storefront/TariffQuiz').then((module) => ({ default: module.TariffQuiz })),
);

const FORMAT_FILTERS: readonly (SimFormat | 'all')[] = ['all', 'eSIM', 'салон'];

function QuizSkeleton() {
  return (
    <Card className="p-5 sm:p-7" role="status" aria-label="Загрузка подбора тарифа">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-80 max-w-full" />
        <Skeleton className="h-4 w-full max-w-lg" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      </div>
    </Card>
  );
}

export default function TariffsPage() {
  const activeTariffs = useAppSelector(selectActiveTariffs);

  const priceMax = useMemo(() => {
    const max = activeTariffs.reduce((value, tariff) => Math.max(value, tariff.price), 0);
    return Math.max(500, Math.ceil(max / 100) * 100);
  }, [activeTariffs]);

  const [query, setQuery] = useState('');
  const [useFilter, setUseFilter] = useState<TariffUse | 'all'>('all');
  const [format, setFormat] = useState<SimFormat | 'all'>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, priceMax]);
  const [sort, setSort] = useState<TariffSort>('popular');
  const [selected, setSelected] = useState<Tariff | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const result = activeTariffs.filter((tariff) => {
      const matchesSearch =
        search.length === 0 ||
        tariff.name.toLowerCase().includes(search) ||
        tariff.description.toLowerCase().includes(search) ||
        tariff.packages.some((pack) => pack.title.toLowerCase().includes(search));
      const matchesUse = useFilter === 'all' || tariffUses(tariff).includes(useFilter);
      const matchesFormat = format === 'all' || tariff.formats.includes(format);
      const matchesPrice = tariff.price >= priceRange[0] && tariff.price <= priceRange[1];
      return matchesSearch && matchesUse && matchesFormat && matchesPrice;
    });
    return sortTariffs(result, sort);
  }, [activeTariffs, query, useFilter, format, priceRange, sort]);

  const hasFilters =
    query.length > 0 ||
    useFilter !== 'all' ||
    format !== 'all' ||
    priceRange[0] !== 0 ||
    priceRange[1] !== priceMax;

  const resetFilters = () => {
    setQuery('');
    setUseFilter('all');
    setFormat('all');
    setPriceRange([0, priceMax]);
    setSort('popular');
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
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Link to="/numbers" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
              Выбрать номер
            </Link>
          </>
        }
      />

      <Section className="pt-6 sm:pt-8">
        <Reveal>
          <SelectedNumberPanel />
        </Reveal>

        <div className="mt-8 sm:mt-10">
          <SectionHeading
            eyebrow="Линейка МегаФона"
            title="Все тарифы"
            description="Фильтруйте по задаче, формату и цене. Подробности по каждому тарифу — в карточке."
            action={
              hasFilters ? (
                <Button variant="ghost" onClick={resetFilters}>
                  <X className="size-4" aria-hidden />
                  Сбросить фильтры
                </Button>
              ) : null
            }
          />

          <Card className="mt-5 p-4 sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <Label htmlFor="tariff-search" className="mb-2 block">
                  Поиск по тарифам
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden
                  />
                  <Input
                    id="tariff-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Например, безлимит или для планшета"
                    className="pl-10"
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
                    {(Object.keys(TARIFF_SORT_LABELS) as TariffSort[]).map((value) => (
                      <SelectItem key={value} value={value}>
                        {TARIFF_SORT_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 grid gap-5 lg:grid-cols-[1.1fr_1fr_1.1fr]">
              <div>
                <Label className="mb-2 block">Для чего тариф</Label>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Тип тарифа">
                  {TARIFF_USE_FILTERS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setUseFilter(item.value)}
                      aria-pressed={useFilter === item.value}
                      className={cn(
                        'inline-flex h-11 items-center rounded-pill border px-3.5 text-sm font-semibold transition-colors',
                        useFilter === item.value
                          ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                          : 'border-line-strong bg-surface text-ink-soft hover:border-brand-300 hover:bg-brand-50',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="mb-2 block">Формат получения</Label>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Формат получения">
                  {FORMAT_FILTERS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setFormat(item)}
                      aria-pressed={format === item}
                      className={cn(
                        'inline-flex h-11 items-center justify-center rounded-xl border px-2 text-xs font-semibold transition-colors',
                        format === item
                          ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                          : 'border-line-strong bg-surface text-ink-soft hover:border-brand-300 hover:bg-brand-50',
                      )}
                    >
                      {FORMAT_FILTER_LABELS[item]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="tariff-price">Цена в месяц</Label>
                  <span className="text-[11px] font-semibold text-ink-soft tabular-nums">
                    {formatPrice(priceRange[0])} — {formatPrice(priceRange[1])}
                  </span>
                </div>
                <Slider
                  id="tariff-price"
                  className="mt-3"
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
            <p className="text-sm font-semibold text-ink">
              Найдено <span className="tabular-nums">{formatNumber(filtered.length)}</span>{' '}
              {pluralizeRu(filtered.length, ['тариф', 'тарифа', 'тарифов'])}
            </p>
            {hasFilters ? (
              <p className="text-xs text-ink-muted">фильтры учтены</p>
            ) : null}
          </div>

          {filtered.length > 0 ? (
            <StaggerList className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                  <SlidersHorizontal className="size-4" aria-hidden />
                  Сбросить фильтры
                </Button>
              }
            />
          )}
        </div>
      </Section>

      <Section id="quiz-section" className="scroll-mt-24 border-y border-line/60 bg-surface/50">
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
          description="Цена, пакеты интернета и минут, безлимит на соцсети, формат получения и дополнительные пакеты — всё в одной таблице."
        />
        <div className="mt-5">
          <TariffCompare tariffs={compareTariffs} />
        </div>
      </Section>

      <Section className="pt-4">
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
