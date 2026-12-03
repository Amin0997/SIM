import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { NumberCategory, PhoneNumber } from '@/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { toast } from '@/components/ui';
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
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { EmptyState } from '@/components/site/EmptyState';
import { PageHero, Section } from '@/components/site/Section';
import { CtaBanner } from '@/components/site/CtaBanner';
import { StaggerList } from '@/components/site/motion';
import { NumberCard } from '@/features/storefront/NumberCard';
import { NumberDetailSheet } from '@/features/storefront/NumberDetailSheet';
import {
  DEFAULT_NUMBER_SORT,
  NUMBER_SORT_LABELS,
  NUMBER_SORT_OPTIONS,
  normalizeDigits,
  numberMatchesQuery,
  sortNumbers,
  type NumberSort,
} from '@/features/storefront/number-utils';
import { useActiveNumbers, useCategories } from '@/api/hooks';
import { ServerUnavailable } from '@/components/site/ServerUnavailable';
import { Skeleton } from '@/components/ui/skeleton';
import {
  categoryLabel,
  cn,
  finalNumberPrice,
  formatPrice,
  numberDiscountPercent,
  pluralizeRu,
} from '@/lib/utils';

const PRICE_MIN = 0;
const PRICE_MAX = 25000;
const PAGE_SIZE = 12;

/** «Активный фильтр» — `active-pill` старого каталога: мятная пилюля с крестиком. */
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-pill bg-accent-tint py-[5px] pl-3 pr-1.5 text-sm font-bold text-accent-deeper">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Убрать фильтр: ${label}`}
        className="relative grid size-7 place-items-center rounded-full bg-[rgba(0,122,61,0.12)] text-accent-deeper transition-colors hover:bg-[rgba(0,122,61,0.24)] before:absolute before:-inset-2 before:content-['']"
      >
        <X className="size-3.5" strokeWidth={2.6} aria-hidden />
      </button>
    </span>
  );
}

export default function NumbersPage() {
  const [searchParams] = useSearchParams();
  const { items: numbers, isLoading, isError, errorMessage, refetch, isFetching } = useActiveNumbers();
  const { items: categories } = useCategories();
  const categoryFilters = useMemo(
    () => [
      { value: 'all' as const, label: 'Все' },
      ...categories.map((item) => ({ value: item.name, label: item.name })),
    ],
    [categories],
  );

  const [query, setQuery] = useState(() => normalizeDigits(searchParams.get('digits') ?? ''));
  const [category, setCategory] = useState<NumberCategory | 'all'>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([PRICE_MIN, PRICE_MAX]);
  const [discountOnly, setDiscountOnly] = useState(false);
  const [sort, setSort] = useState<NumberSort>(DEFAULT_NUMBER_SORT);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [newIds, setNewIds] = useState<Set<string>>(() => new Set());
  const listRef = useRef<HTMLDivElement | null>(null);
  const newHighlightTimer = useRef<number | null>(null);
  const [selected, setSelected] = useState<PhoneNumber | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const result = numbers.filter(
      (number) =>
        numberMatchesQuery(number, query) &&
        (category === 'all' || number.category === category) &&
        finalNumberPrice(number) >= priceRange[0] &&
        finalNumberPrice(number) <= priceRange[1] &&
        (!discountOnly || numberDiscountPercent(number) > 0),
    );
    return sortNumbers(result, sort);
  }, [numbers, query, category, priceRange, discountOnly, sort]);

  /*
   * «Показать ещё»: счётчик листается только по клику. Раньше он сбрасывался
   * эффектом на массив зависимостей — при любой смене фильтра React успевал
   * перерисовать список раньше эффекта, и клик «терялся». Теперь сброс
   * видимого количества делают сами обработчики фильтров/сортировки.
   */
  const resetPaging = () => setVisibleCount(PAGE_SIZE);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visible.length;
  const remaining = filtered.length - visible.length;
  const nextPageSize = Math.min(PAGE_SIZE, remaining);

  /*
   * «Показать ещё»: добавляет следующую страницу, подсвечивает новые карточки,
   * плавно прокручивает к первой из них и сообщает об этом тостом.
   * Так пользователь видит, что данные действительно подгрузились.
   */
  const showMore = () => {
    const previousCount = visible.length;
    const nextCount = Math.min(filtered.length, previousCount + PAGE_SIZE);
    const added = nextCount - previousCount;
    if (added <= 0) return;

    setVisibleCount(nextCount);
    setNewIds(new Set(filtered.slice(previousCount, nextCount).map((item) => item.id)));

    if (newHighlightTimer.current !== null) {
      window.clearTimeout(newHighlightTimer.current);
    }
    newHighlightTimer.current = window.setTimeout(() => setNewIds(new Set()), 1800);

    toast.success(
      `Показаны ещё ${added} ${pluralizeRu(added, ['номер', 'номера', 'номеров'])}`,
      { description: `Всего на странице: ${nextCount} из ${filtered.length}` },
    );

    // Прокрутка к первой новой карточке — после того как React смонтирует их.
    window.requestAnimationFrame(() => {
      const cards = listRef.current?.querySelectorAll<HTMLElement>('[role=article]');
      const target = cards?.[previousCount];
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
  };

  useEffect(
    () => () => {
      if (newHighlightTimer.current !== null) window.clearTimeout(newHighlightTimer.current);
    },
    [],
  );

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setPriceRange([PRICE_MIN, PRICE_MAX]);
    setDiscountOnly(false);
    setSort(DEFAULT_NUMBER_SORT);
    resetPaging();
  };

  /* Смена любого фильтра/сортировки начинает листинг с первой страницы. */
  const changeQuery = (value: string) => {
    setQuery(normalizeDigits(value));
    resetPaging();
  };
  const changeCategory = (value: NumberCategory | 'all') => {
    setCategory(value);
    resetPaging();
  };
  const changePriceRange = (value: [number, number]) => {
    setPriceRange(value);
    resetPaging();
  };
  const changeDiscountOnly = (value: boolean) => {
    setDiscountOnly(value);
    resetPaging();
  };
  const changeSort = (value: NumberSort) => {
    setSort(value);
    resetPaging();
  };

  const openDetails = (number: PhoneNumber) => {
    setSelected(number);
    setSheetOpen(true);
  };

  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (query) {
    chips.push({ key: 'query', label: `Цифры: ${query}`, onRemove: () => changeQuery('') });
  }
  if (category !== 'all') {
    const label = categoryLabel(category);
    chips.push({ key: 'category', label, onRemove: () => changeCategory('all') });
  }
  if (priceRange[0] !== PRICE_MIN || priceRange[1] !== PRICE_MAX) {
    chips.push({
      key: 'price',
      label: `Цена: ${formatPrice(priceRange[0])} — ${formatPrice(priceRange[1])}`,
      onRemove: () => changePriceRange([PRICE_MIN, PRICE_MAX]),
    });
  }
  if (discountOnly) {
    chips.push({
      key: 'discount',
      label: 'Только со скидкой',
      onRemove: () => changeDiscountOnly(false),
    });
  }

  return (
    <div>
      <PageHero
        eyebrow="Каталог номеров"
        title="Номера МегаФона"
        description="Номера МегаФона по категориям — с подключением eSIM за 5 минут или выдачей в салоне. Номер — основной продукт, тариф подключите следующим шагом."
        badges={['Только МегаФон', 'eSIM или салон', 'Возврат 14 дней']}
        actions={
          <Link to="/tariffs" className={cn(buttonVariants({ variant: 'ghost' }))}>
            Подобрать тариф
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

      <Section className="pt-8 pb-[clamp(40px,5vw,72px)] sm:pt-10">
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-[clamp(20px,2.6vw,36px)]">
          {/* Фильтры старого каталога: белая карточка 1.5px, radius 32, sticky. */}
          <aside className="lg:sticky lg:top-[92px] lg:max-h-[calc(100dvh-108px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
            <Card className="grid gap-5 rounded-xl p-[22px] pb-[18px]">
              {/*
               * Высота строки заголовка фиксирована (44px), а «Сбросить» всегда
               * занимает место — просто невидимо без активных фильтров. Иначе
               * появление кнопки перекраивало карточку и поля «прыгали».
               */}
              <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className="flex min-w-0 items-center gap-2 text-[21px] font-extrabold tracking-tight text-ink">
                  <SlidersHorizontal className="size-[18px] shrink-0 text-accent-dark" aria-hidden />
                  Фильтры
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 items-center rounded-pill px-1 text-[14.5px] font-bold text-accent-dark underline decoration-2 underline-offset-4 transition-[color,opacity] duration-150 hover:text-accent-deeper',
                    chips.length === 0 && 'pointer-events-none invisible',
                  )}
                  aria-hidden={chips.length === 0 || undefined}
                  tabIndex={chips.length === 0 ? -1 : 0}
                >
                  Сбросить
                </button>
              </div>

              <div className="grid gap-2.5">
                <Label htmlFor="numbers-search">Поиск по цифрам</Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted"
                    aria-hidden
                  />
                  <Input
                    id="numbers-search"
                    value={query}
                    onChange={(event) => changeQuery(event.target.value)}
                    placeholder="Например, 777"
                    inputMode="numeric"
                    autoComplete="off"
                    className="pl-11"
                  />
                </div>
              </div>

              <div className="grid gap-2.5">
                <Label>Категория</Label>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Категория номера">
                  {categoryFilters.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => changeCategory(item.value)}
                      aria-pressed={category === item.value}
                      className={cn(
                        'inline-flex min-h-11 items-center justify-center rounded-pill border-2 px-2.5 text-[15px] font-bold transition-[border-color,background-color,color] duration-160',
                        category === item.value
                          ? 'border-ink bg-ink text-mint-ink'
                          : 'border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-ink',
                      )}
                    >
                      {categoryLabel(item.label)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="numbers-price">Цена</Label>
                  <span className="rounded-pill bg-accent-tint px-2.5 py-1 text-[15.5px] font-extrabold text-accent-dark tabular-nums">
                    {formatPrice(priceRange[0])} — {formatPrice(priceRange[1])}
                  </span>
                </div>
                <Slider
                  id="numbers-price"
                  className="mt-1"
                  min={PRICE_MIN}
                  max={PRICE_MAX}
                  step={100}
                  value={priceRange}
                  onValueChange={(value) => {
                    changePriceRange([value[0] ?? PRICE_MIN, value[1] ?? PRICE_MAX]);
                  }}
                  aria-label="Диапазон цены номера"
                />
              </div>

              <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border-[1.5px] border-line bg-canvas-alt px-3.5 py-2.5">
                <Label htmlFor="discount-only" className="cursor-pointer">
                  Только со скидкой
                </Label>
                <Switch
                  id="discount-only"
                  checked={discountOnly}
                  onCheckedChange={changeDiscountOnly}
                />
              </div>
            </Card>
          </aside>

          <div className="min-w-0">
            <div className="mb-[18px] flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
              <p className="text-[16.5px] font-bold text-ink-soft" aria-live="polite">
                Найдено <b className="font-bold text-ink tabular-nums">{filtered.length}</b>{' '}
                {pluralizeRu(filtered.length, ['номер', 'номера', 'номеров'])}
              </p>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <Label htmlFor="numbers-sort" className="sr-only">
                  Сортировка
                </Label>
                <Select value={sort} onValueChange={(value) => changeSort(value as NumberSort)}>
                  <SelectTrigger id="numbers-sort" className="w-full sm:w-60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NUMBER_SORT_OPTIONS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {NUMBER_SORT_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Активные фильтры: блок плавно раскрывается по высоте, без скачка карточек. */}
            <div
              className={cn(
                'grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out',
                chips.length > 0
                  ? 'mb-4 grid-rows-[1fr] opacity-100'
                  : 'mb-0 grid-rows-[0fr] opacity-0',
              )}
              aria-hidden={chips.length === 0 || undefined}
            >
              <div className="min-h-0 overflow-hidden">
                <ul className="flex flex-wrap gap-2" aria-label="Активные фильтры">
                  {chips.map((chip) => (
                    <li key={chip.key}>
                      <FilterChip label={chip.label} onRemove={chip.onRemove} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {isError ? (
              <ServerUnavailable
                className="mt-4"
                message={errorMessage ?? 'Не удалось загрузить каталог номеров.'}
                onRetry={refetch}
                isRetrying={isFetching}
              />
            ) : isLoading ? (
              <div
                className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
                aria-busy="true"
                aria-label="Загрузка номеров"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-[190px] w-full rounded-lg" />
                ))}
              </div>
            ) : visible.length > 0 ? (
              <>
                <div ref={listRef}>
                  <StaggerList className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                    {visible.map((number) => (
                      <NumberCard
                        key={number.id}
                        number={number}
                        highlightQuery={query}
                        onDetails={openDetails}
                        className={newIds.has(number.id) ? 'card-added' : undefined}
                      />
                    ))}
                  </StaggerList>
                </div>
                {hasMore ? (
                  <div className="mt-8 flex flex-col items-center gap-2">
                    <Button
                      variant="ghost"
                      size="lg"
                      onClick={showMore}
                      data-testid="show-more-numbers"
                    >
                      Показать ещё
                      <span className="rounded-pill bg-accent-tint px-2 py-0.5 text-[13.5px] font-extrabold text-accent-deeper tabular-nums">
                        {nextPageSize}
                      </span>
                      <ChevronDown className="size-[18px]" aria-hidden />
                    </Button>
                    <p className="text-[13.5px] font-semibold text-ink-muted tabular-nums" aria-live="polite">
                      Показано {visible.length} из {filtered.length}
                    </p>
                  </div>
                ) : null}
              </>
            ) : (
              <EmptyState
                className="mt-4"
                icon={SearchX}
                title="Ничего не нашлось"
                description="Попробуйте изменить цифры или сбросить фильтры — выберите категорию и цену."
                action={
                  <Button onClick={resetFilters}>
                    <RotateCcw className="size-[18px]" aria-hidden />
                    Сбросить фильтры
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </Section>

      <Section className="pt-0">
        <CtaBanner
          title="Номер выбран — остался тариф"
          description="Подберём тариф МегаФона за три вопроса или покажем всю линейку с пакетами и ценами."
          primary={{ to: '/tariffs', label: 'Подобрать тариф' }}
          secondary={{ to: '/how', label: 'Как это работает' }}
        />
      </Section>

      <NumberDetailSheet number={selected} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
