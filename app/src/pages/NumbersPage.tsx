import { useEffect, useMemo, useState } from 'react';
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
import type { NumberCategory, PhoneNumber, SimFormat } from '@/types';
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
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { EmptyState } from '@/components/site/EmptyState';
import { PageHero, Section } from '@/components/site/Section';
import { CtaBanner } from '@/components/site/CtaBanner';
import { StaggerList } from '@/components/site/motion';
import { NumberCard } from '@/features/storefront/NumberCard';
import { NumberDetailSheet } from '@/features/storefront/NumberDetailSheet';
import {
  NUMBER_CATEGORY_FILTERS,
  NUMBER_SORT_LABELS,
  normalizeDigits,
  numberMatchesQuery,
  sortNumbers,
  type NumberSort,
} from '@/features/storefront/number-utils';
import { FORMAT_FILTER_LABELS } from '@/features/storefront/constants';
import { useAppSelector } from '@/app/hooks';
import { selectActiveNumbers } from '@/features/numbers/numbersSlice';
import {
  cn,
  finalNumberPrice,
  formatPrice,
  numberDiscountPercent,
  pluralizeRu,
} from '@/lib/utils';

const PRICE_MIN = 0;
const PRICE_MAX = 25000;
const PAGE_SIZE = 12;

const FORMAT_FILTERS: readonly (SimFormat | 'all')[] = ['all', 'eSIM', 'салон'];

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-brand-200 bg-brand-50 py-1 pl-3 pr-1.5 text-xs font-semibold text-brand-800">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Убрать фильтр: ${label}`}
        className="grid size-7 place-items-center rounded-full text-brand-700 transition-colors hover:bg-brand-200"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}

export default function NumbersPage() {
  const [searchParams] = useSearchParams();
  const numbers = useAppSelector(selectActiveNumbers);

  const [query, setQuery] = useState(() => normalizeDigits(searchParams.get('digits') ?? ''));
  const [category, setCategory] = useState<NumberCategory | 'all'>('all');
  const [format, setFormat] = useState<SimFormat | 'all'>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([PRICE_MIN, PRICE_MAX]);
  const [discountOnly, setDiscountOnly] = useState(false);
  const [sort, setSort] = useState<NumberSort>('popular');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<PhoneNumber | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const result = numbers.filter(
      (number) =>
        numberMatchesQuery(number, query) &&
        (category === 'all' || number.category === category) &&
        (format === 'all' || number.format === format) &&
        finalNumberPrice(number) >= priceRange[0] &&
        finalNumberPrice(number) <= priceRange[1] &&
        (!discountOnly || numberDiscountPercent(number) > 0),
    );
    return sortNumbers(result, sort);
  }, [numbers, query, category, format, priceRange, discountOnly, sort]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, category, format, priceRange, discountOnly, sort]);

  const visible = filtered.slice(0, visibleCount);

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setFormat('all');
    setPriceRange([PRICE_MIN, PRICE_MAX]);
    setDiscountOnly(false);
    setSort('popular');
  };

  const openDetails = (number: PhoneNumber) => {
    setSelected(number);
    setSheetOpen(true);
  };

  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (query) {
    chips.push({ key: 'query', label: `Цифры: ${query}`, onRemove: () => setQuery('') });
  }
  if (category !== 'all') {
    const label = NUMBER_CATEGORY_FILTERS.find((item) => item.value === category)?.label ?? category;
    chips.push({ key: 'category', label, onRemove: () => setCategory('all') });
  }
  if (format !== 'all') {
    chips.push({
      key: 'format',
      label: FORMAT_FILTER_LABELS[format],
      onRemove: () => setFormat('all'),
    });
  }
  if (priceRange[0] !== PRICE_MIN || priceRange[1] !== PRICE_MAX) {
    chips.push({
      key: 'price',
      label: `Цена: ${formatPrice(priceRange[0])} — ${formatPrice(priceRange[1])}`,
      onRemove: () => setPriceRange([PRICE_MIN, PRICE_MAX]),
    });
  }
  if (discountOnly) {
    chips.push({
      key: 'discount',
      label: 'Только со скидкой',
      onRemove: () => setDiscountOnly(false),
    });
  }

  return (
    <div>
      <PageHero
        eyebrow="Каталог номеров"
        title="Номера МегаФона"
        description="Красивые, зеркальные и простые номера с подключением eSIM за 5 минут или выдачей в салоне. Номер — основной продукт, тариф подключите следующим шагом."
        badges={['Только МегаФон', 'eSIM или салон', 'Возврат 14 дней']}
        actions={
          <Link to="/tariffs" className={cn(buttonVariants({ variant: 'outline' }))}>
            Подобрать тариф
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

      <Section className="pt-8 sm:pt-10">
        <div className="grid gap-6 lg:grid-cols-[272px_1fr] lg:gap-8">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <SlidersHorizontal className="size-4 text-brand-600" aria-hidden />
                  Фильтры
                </h2>
                {chips.length > 0 ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800 hover:underline"
                  >
                    Сбросить
                  </button>
                ) : null}
              </div>

              <div className="mt-4 flex flex-col gap-5">
                <div>
                  <Label htmlFor="numbers-search" className="mb-2 block">
                    Поиск по цифрам
                  </Label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden
                    />
                    <Input
                      id="numbers-search"
                      value={query}
                      onChange={(event) => setQuery(normalizeDigits(event.target.value))}
                      placeholder="Например, 777"
                      inputMode="numeric"
                      autoComplete="off"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block">Категория</Label>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Категория номера">
                    {NUMBER_CATEGORY_FILTERS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setCategory(item.value)}
                        aria-pressed={category === item.value}
                        className={cn(
                          'inline-flex h-11 items-center rounded-pill border px-3.5 text-sm font-semibold transition-colors',
                          category === item.value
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
                    <Label htmlFor="numbers-price">Цена</Label>
                    <span className="text-[11px] font-semibold text-ink-soft tabular-nums">
                      {formatPrice(priceRange[0])} — {formatPrice(priceRange[1])}
                    </span>
                  </div>
                  <Slider
                    id="numbers-price"
                    className="mt-3"
                    min={PRICE_MIN}
                    max={PRICE_MAX}
                    step={100}
                    value={priceRange}
                    onValueChange={(value) => {
                      setPriceRange([value[0] ?? PRICE_MIN, value[1] ?? PRICE_MAX]);
                    }}
                    aria-label="Диапазон цены номера"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5">
                  <Label htmlFor="discount-only" className="cursor-pointer">
                    Только со скидкой
                  </Label>
                  <Switch
                    id="discount-only"
                    checked={discountOnly}
                    onCheckedChange={setDiscountOnly}
                  />
                </div>
              </div>
            </Card>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-ink">
                Найдено{' '}
                <span className="tabular-nums">{filtered.length}</span>{' '}
                {pluralizeRu(filtered.length, ['номер', 'номера', 'номеров'])}
              </p>
              <div className="flex items-center gap-2">
                <Label htmlFor="numbers-sort" className="sr-only">
                  Сортировка
                </Label>
                <Select value={sort} onValueChange={(value) => setSort(value as NumberSort)}>
                  <SelectTrigger id="numbers-sort" className="w-full sm:w-60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(NUMBER_SORT_LABELS) as NumberSort[]).map((value) => (
                      <SelectItem key={value} value={value}>
                        {NUMBER_SORT_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {chips.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <FilterChip key={chip.key} label={chip.label} onRemove={chip.onRemove} />
                ))}
              </div>
            ) : null}

            {visible.length > 0 ? (
              <>
                <StaggerList className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visible.map((number) => (
                    <NumberCard
                      key={number.id}
                      number={number}
                      highlightQuery={query}
                      onDetails={openDetails}
                    />
                  ))}
                </StaggerList>
                {filtered.length > visible.length ? (
                  <div className="mt-8 flex flex-col items-center gap-2">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    >
                      Показать ещё
                      <ChevronDown className="size-4" aria-hidden />
                    </Button>
                    <p className="text-xs text-ink-muted tabular-nums">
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
                description="Попробуйте изменить цифры или сбросить фильтры — в каталоге есть красивые, зеркальные и простые номера."
                action={
                  <Button onClick={resetFilters}>
                    <RotateCcw className="size-4" aria-hidden />
                    Сбросить фильтры
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </Section>

      <Section className="pt-4">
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
