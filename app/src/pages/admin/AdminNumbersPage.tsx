import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, Pencil, Plus, RotateCcw, Search, Smartphone, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui';
import { useDeleteNumberMutation, useUpdateNumberMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useAllNumbers, useCategories } from '@/api/hooks';
import type { PhoneNumber } from '@/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  ConfirmDialog,
} from '@/features/admin/components';
import { NUMBER_SORT_OPTIONS, type AdminSort } from '@/features/admin/constants';
import { sortAdminNumbers } from '@/features/admin/schemas';
import {
  categoryLabel,
  digitsFromPhone,
  finalNumberPrice,
  formatPrice,
  numberDiscountPercent,
  pluralizeRu,
} from '@/lib/utils';

type StatusFilter = 'all' | 'active' | 'inactive';
type CategoryFilter = PhoneNumber['category'] | 'all';

/**
 * Список номеров: поиск, фильтры, сортировка (цена/скидка/новые — без
 * популярности), переключение активности и удаление. Все действия идут в API.
 */
export default function AdminNumbersPage() {
  const numbers = useAllNumbers();
  const categories = useCategories();
  const [searchParams] = useSearchParams();
  const [updateNumber, updateState] = useUpdateNumberMutation();
  const [deleteNumber, deleteState] = useDeleteNumberMutation();
  const reduceMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  // Категорию можно открыть ссылкой из раздела «Категории»: /admin/numbers?category=...
  const [category, setCategory] = useState<CategoryFilter>(
    () => searchParams.get('category') ?? 'all',
  );
  const [popularOnly, setPopularOnly] = useState(false);
  const [sort, setSort] = useState<AdminSort>('newest');
  const [pendingDelete, setPendingDelete] = useState<PhoneNumber | null>(null);
  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);

  const items = numbers.items;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digitsQuery = digitsFromPhone(query);
    const result = items.filter((numberDoc) => {
      if (status === 'active' && !numberDoc.active) return false;
      if (status === 'inactive' && numberDoc.active) return false;
      if (category !== 'all' && numberDoc.category !== category) return false;
      if (popularOnly && !numberDoc.popular) return false;
      if (!q) return true;
      const byDigits = digitsQuery.length > 0 && numberDoc.digits.includes(digitsQuery);
      const byTags = numberDoc.tags.some((tag) => tag.toLowerCase().includes(q));
      const byCategory = categoryLabel(numberDoc.category).toLowerCase().includes(q);
      const byDescription = numberDoc.description?.toLowerCase().includes(q) ?? false;
      return byDigits || byTags || byCategory || byDescription;
    });
    return sortAdminNumbers(result, sort);
  }, [items, query, status, category, popularOnly, sort]);

  const activeCount = items.filter((numberDoc) => numberDoc.active).length;
  const popularCount = items.filter((numberDoc) => numberDoc.popular).length;
  const hasFilters =
    query.trim() !== '' || status !== 'all' || category !== 'all' || popularOnly;

  function resetFilters() {
    setQuery('');
    setStatus('all');
    setCategory('all');
    setPopularOnly(false);
  }

  async function handleToggle(numberDoc: PhoneNumber) {
    setPendingToggleId(numberDoc.id);
    try {
      await updateNumber({ id: numberDoc.id, changes: { active: !numberDoc.active } }).unwrap();
      toast.success(
        numberDoc.active
          ? `Номер ${numberDoc.number} скрыт из каталога`
          : `Номер ${numberDoc.number} опубликован`,
      );
    } catch (error) {
      toast.error('Не удалось изменить статус', { description: queryErrorMessage(error as never) });
    } finally {
      setPendingToggleId(null);
    }
  }

  async function handleDelete(numberDoc: PhoneNumber) {
    try {
      await deleteNumber(numberDoc.id).unwrap();
      toast.success(`Номер ${numberDoc.number} удалён`);
    } catch (error) {
      toast.error('Не удалось удалить номер', { description: queryErrorMessage(error as never) });
    }
  }

  const isBusy = updateState.isLoading || deleteState.isLoading;

  return (
    <div>
      <AdminPageHeader
        title="Номера"
        description={
          numbers.isLoading
            ? 'Загружаем каталог с сервера…'
            : `${items.length} ${pluralizeRu(items.length, ['номер', 'номера', 'номеров'])} в каталоге, ${activeCount} активных, ${popularCount} в подборке недели. Скидка в процентах и ручная цена сразу меняют цену на витрине.`
        }
      >
        <Link to="/admin/numbers/new" className={buttonVariants({ variant: 'primary' })}>
          <Plus className="size-4" aria-hidden />
          Добавить номер
        </Link>
      </AdminPageHeader>

      {numbers.isError ? (
        <AdminErrorState
          message={numbers.errorMessage ?? 'Не удалось загрузить каталог номеров.'}
          onRetry={numbers.refetch}
          isRetrying={numbers.isFetching}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line p-3 sm:p-4 xl:flex-row xl:items-center">
            <div className="relative w-full xl:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                aria-hidden
              />
              <Input
                type="search"
                placeholder="Поиск: 777, суффикс, тег…"
                aria-label="Поиск номеров"
                className="pl-10"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
              <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
                <SelectTrigger className="sm:w-40" aria-label="Фильтр по статусу">
                  <SelectValue placeholder="Статус" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="active">Активные</SelectItem>
                  <SelectItem value="inactive">Скрытые</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={(value) => setCategory(value as CategoryFilter)}>
                <SelectTrigger className="sm:w-40" aria-label="Фильтр по категории">
                  <SelectValue placeholder="Категория" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все категории</SelectItem>
                  {categories.items.map((option) => (
                    <SelectItem key={option.id} value={option.name}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(value) => setSort(value as AdminSort)}>
                <SelectTrigger className="sm:w-48" aria-label="Сортировка номеров">
                  <SelectValue placeholder="Сортировка" />
                </SelectTrigger>
                <SelectContent>
                  {NUMBER_SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <label className="col-span-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md border-[1.5px] border-line bg-canvas-alt px-3.5 text-sm font-bold text-ink-soft sm:col-span-1 sm:justify-start">
                <span className="flex items-center gap-1.5">
                  <Flame className="size-4 text-[#C77A10]" aria-hidden />
                  Только популярные
                </span>
                <Switch
                  checked={popularOnly}
                  onCheckedChange={setPopularOnly}
                  aria-label="Только популярные"
                />
              </label>
              {hasFilters ? (
                <Button variant="ghost" onClick={resetFilters} className="col-span-2 sm:col-span-1">
                  <RotateCcw className="size-4" aria-hidden />
                  Сбросить
                </Button>
              ) : null}
            </div>
            <p className="text-xs font-semibold text-ink-muted xl:ml-auto">
              Найдено {filtered.length} из {items.length}
            </p>
          </div>

          {numbers.isLoading ? (
            <div className="space-y-3 p-4" aria-busy="true" aria-label="Загрузка номеров">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="size-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                    <Skeleton className="h-3 w-24 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-pill" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-4">
              <AdminEmptyState
                icon={Smartphone}
                title={items.length === 0 ? 'В каталоге пока нет номеров' : 'Ничего не найдено'}
                description={
                  items.length === 0
                    ? 'Добавьте первый номер — он сразу появится на витрине.'
                    : 'Попробуйте изменить запрос или сбросить фильтры.'
                }
              >
                {items.length === 0 ? (
                  <Link to="/admin/numbers/new" className={buttonVariants({ size: 'sm' })}>
                    <Plus className="size-4" aria-hidden />
                    Добавить номер
                  </Link>
                ) : (
                  <Button size="sm" variant="outline" onClick={resetFilters}>
                    <RotateCcw className="size-4" aria-hidden />
                    Сбросить фильтры
                  </Button>
                )}
              </AdminEmptyState>
            </div>
          ) : (
            <>
              {/* Таблица (xl+) */}
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas/60 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                      <th scope="col" className="px-4 py-3">Номер</th>
                      <th scope="col" className="px-3 py-3">Категория</th>
                      <th scope="col" className="px-3 py-3 text-right">База</th>
                      <th scope="col" className="px-3 py-3 text-right">Скидка</th>
                      <th scope="col" className="px-3 py-3 text-right">Итог</th>
                      <th scope="col" className="px-3 py-3">Статус</th>
                      <th scope="col" className="px-4 py-3 text-right">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((numberDoc, index) => {
                      const discount = numberDiscountPercent(numberDoc);
                      return (
                        <motion.tr
                          key={numberDoc.id}
                          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: Math.min(index, 12) * 0.02,
                            ease: 'easeOut',
                          }}
                          className="border-b border-line/70 transition-colors last:border-b-0 hover:bg-canvas/60"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                                <Smartphone className="size-4" aria-hidden />
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-ink tabular-nums">{numberDoc.number}</p>
                                <p className="truncate text-xs text-ink-muted">
                                  {numberDoc.tags.length > 0
                                    ? numberDoc.tags.slice(0, 3).join(' · ')
                                    : 'Без тегов'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="secondary">{categoryLabel(numberDoc.category)}</Badge>
                              {numberDoc.popular ? (
                                <Badge variant="mint" size="sm" className="gap-1">
                                  <Flame aria-hidden />
                                  Популярный
                                </Badge>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-ink-soft">
                            {formatPrice(numberDoc.basePrice)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            {discount > 0 ? (
                              <Badge variant="discount">−{discount}%</Badge>
                            ) : (
                              <span className="text-ink-muted">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-ink tabular-nums">
                            {formatPrice(finalNumberPrice(numberDoc))}
                            {numberDoc.manualPrice !== null ? (
                              <span className="ml-1 text-[11px] font-semibold text-brand-700">
                                ручная
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={numberDoc.active}
                                disabled={isBusy && pendingToggleId === numberDoc.id}
                                onCheckedChange={() => void handleToggle(numberDoc)}
                                aria-label={
                                  numberDoc.active
                                    ? `Скрыть номер ${numberDoc.number}`
                                    : `Опубликовать номер ${numberDoc.number}`
                                }
                              />
                              <span className="text-xs font-medium text-ink-muted">
                                {numberDoc.active ? 'Активен' : 'Скрыт'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                to={`/admin/numbers/${numberDoc.id}`}
                                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                                aria-label={`Редактировать номер ${numberDoc.number}`}
                              >
                                <Pencil className="size-4" aria-hidden />
                              </Link>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                                aria-label={`Удалить номер ${numberDoc.number}`}
                                onClick={() => setPendingDelete(numberDoc)}
                              >
                                <Trash2 className="size-4" aria-hidden />
                              </Button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Карточки (mobile/tablet) */}
              <ul className="divide-y divide-line xl:hidden">
                {filtered.map((numberDoc, index) => {
                  const discount = numberDiscountPercent(numberDoc);
                  return (
                    <motion.li
                      key={numberDoc.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(index, 12) * 0.02,
                        ease: 'easeOut',
                      }}
                      className="p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base font-extrabold text-ink tabular-nums">
                            {numberDoc.number}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">{categoryLabel(numberDoc.category)}</Badge>
                            {numberDoc.popular ? (
                              <Badge variant="mint" size="sm" className="gap-1">
                                <Flame aria-hidden />
                                Популярный
                              </Badge>
                            ) : null}
                            {discount > 0 ? <Badge variant="discount">−{discount}%</Badge> : null}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-base font-extrabold text-ink tabular-nums">
                            {formatPrice(finalNumberPrice(numberDoc))}
                          </p>
                          {discount > 0 ? (
                            <p className="text-xs text-ink-muted line-through tabular-nums">
                              {formatPrice(numberDoc.basePrice)}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {numberDoc.tags.length > 0 ? (
                        <p className="mt-2 truncate text-xs text-ink-muted">
                          {numberDoc.tags.join(' · ')}
                        </p>
                      ) : null}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={numberDoc.active}
                            disabled={isBusy && pendingToggleId === numberDoc.id}
                            onCheckedChange={() => void handleToggle(numberDoc)}
                            aria-label={
                              numberDoc.active
                                ? `Скрыть номер ${numberDoc.number}`
                                : `Опубликовать номер ${numberDoc.number}`
                            }
                          />
                          <span className="text-xs font-medium text-ink-muted">
                            {numberDoc.active ? 'Активен' : 'Скрыт'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Link
                            to={`/admin/numbers/${numberDoc.id}`}
                            className={buttonVariants({ variant: 'outline', size: 'sm' })}
                            aria-label={`Редактировать номер ${numberDoc.number}`}
                          >
                            <Pencil className="size-4" aria-hidden />
                            Изменить
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                            aria-label={`Удалить номер ${numberDoc.number}`}
                            onClick={() => setPendingDelete(numberDoc)}
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </Button>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            </>
          )}
        </Card>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Удалить номер?"
        description={
          pendingDelete
            ? `Номер ${pendingDelete.number} исчезнет из каталога витрины. Действие нельзя отменить.`
            : ''
        }
        confirmLabel="Удалить номер"
        onConfirm={() => {
          if (pendingDelete) void handleDelete(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
