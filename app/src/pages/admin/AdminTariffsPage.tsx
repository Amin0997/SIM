import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Flame, Pencil, Plus, RotateCcw, Search, Trash2, Zap } from 'lucide-react';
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
import { useDeleteTariffMutation, useUpdateTariffMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useAllTariffs } from '@/api/hooks';
import { TARIFF_CATEGORY_LABELS, type Tariff, type TariffPackage } from '@/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  ConfirmDialog,
} from '@/features/admin/components';
import { TARIFF_SORT_OPTIONS, type AdminSort } from '@/features/admin/constants';
import { sortAdminTariffs } from '@/features/admin/schemas';
import { formatPrice, pluralizeRu } from '@/lib/utils';

type StatusFilter = 'all' | 'active' | 'inactive';

function packageSummary(pkg: TariffPackage): string {
  const internet = pkg.internetGb === 'Безлимит' ? 'Безлимит' : `${pkg.internetGb} ГБ`;
  const minutes = pkg.minutes === 'Безлимит' ? 'Безлимит' : `${pkg.minutes} мин`;
  const sms = pkg.sms === 'Безлимит' ? 'СМС безлимит' : `${pkg.sms ?? 0} СМС`;
  return `${internet} · ${minutes} · ${sms}${pkg.socialUnlimited ? ' · соцсети' : ''}`;
}

/** Список тарифов: поиск, статус, сортировка по цене/новизне, правка и удаление. */
export default function AdminTariffsPage() {
  const tariffs = useAllTariffs();
  const [updateTariff] = useUpdateTariffMutation();
  const [deleteTariff] = useDeleteTariffMutation();
  const reduceMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<AdminSort>('newest');
  const [pendingDelete, setPendingDelete] = useState<Tariff | null>(null);
  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);

  const items = tariffs.items;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = items.filter((tariff) => {
      if (status === 'active' && !tariff.active) return false;
      if (status === 'inactive' && tariff.active) return false;
      if (!q) return true;
      return (
        tariff.name.toLowerCase().includes(q) ||
        tariff.description.toLowerCase().includes(q) ||
        tariff.packages.some((pkg) => pkg.title.toLowerCase().includes(q))
      );
    });
    return sortAdminTariffs(result, sort);
  }, [items, query, status, sort]);

  const activeCount = items.filter((tariff) => tariff.active).length;

  async function handleToggle(tariff: Tariff) {
    setPendingToggleId(tariff.id);
    try {
      await updateTariff({ id: tariff.id, changes: { active: !tariff.active } }).unwrap();
      toast.success(
        tariff.active
          ? `Тариф «${tariff.name}» скрыт с витрины`
          : `Тариф «${tariff.name}» опубликован`,
      );
    } catch (error) {
      toast.error('Не удалось изменить статус', { description: queryErrorMessage(error as never) });
    } finally {
      setPendingToggleId(null);
    }
  }

  async function handleDelete(tariff: Tariff) {
    try {
      await deleteTariff(tariff.id).unwrap();
      toast.success(`Тариф «${tariff.name}» удалён`);
    } catch (error) {
      toast.error('Не удалось удалить тариф', { description: queryErrorMessage(error as never) });
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Тарифы"
        description={
          tariffs.isLoading
            ? 'Загружаем тарифы с сервера…'
            : `${items.length} ${pluralizeRu(items.length, ['тариф', 'тарифа', 'тарифов'])}, ${activeCount} активных. Пакеты редактируются вместе с тарифом.`
        }
      >
        <Link to="/admin/tariffs/new" className={buttonVariants({ variant: 'primary' })}>
          <Plus className="size-4" aria-hidden />
          Добавить тариф
        </Link>
      </AdminPageHeader>

      {tariffs.isError ? (
        <AdminErrorState
          message={tariffs.errorMessage ?? 'Не удалось загрузить тарифы.'}
          onRetry={tariffs.refetch}
          isRetrying={tariffs.isFetching}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                aria-hidden
              />
              <Input
                type="search"
                placeholder="Поиск по названию или пакету…"
                aria-label="Поиск тарифов"
                className="bg-surface pl-10"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
              <SelectTrigger className="bg-surface sm:w-40" aria-label="Фильтр по статусу">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="active">Активные</SelectItem>
                <SelectItem value="inactive">Скрытые</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(value) => setSort(value as AdminSort)}>
              <SelectTrigger className="bg-surface sm:w-48" aria-label="Сортировка тарифов">
                <SelectValue placeholder="Сортировка" />
              </SelectTrigger>
              <SelectContent>
                {TARIFF_SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs font-semibold text-ink-muted sm:ml-auto">
              Найдено {filtered.length} из {items.length}
            </p>
          </div>

          {tariffs.isLoading ? (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <li key={index}>
                  <Card className="space-y-3 p-4">
                    <Skeleton className="h-5 w-40 rounded-md" />
                    <Skeleton className="h-7 w-24 rounded-md" />
                    <Skeleton className="h-16 w-full" />
                  </Card>
                </li>
              ))}
            </ul>
          ) : filtered.length === 0 ? (
            <AdminEmptyState
              icon={Zap}
              title={items.length === 0 ? 'Тарифов пока нет' : 'Ничего не найдено'}
              description={
                items.length === 0
                  ? 'Добавьте первый тариф — он появится на витрине сразу после сохранения.'
                  : 'Измените запрос или сбросьте фильтры.'
              }
            >
              {items.length === 0 ? (
                <Link to="/admin/tariffs/new" className={buttonVariants({ size: 'sm' })}>
                  <Plus className="size-4" aria-hidden />
                  Добавить тариф
                </Link>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setStatus('all');
                  }}
                >
                  <RotateCcw className="size-4" aria-hidden />
                  Сбросить фильтры
                </Button>
              )}
            </AdminEmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((tariff, index) => (
                <motion.li
                  key={tariff.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index, 12) * 0.03, ease: 'easeOut' }}
                >
                  <Card className="flex h-full flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-extrabold tracking-tight text-ink">
                          {tariff.name}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {tariff.popular ? (
                            <Badge variant="default">
                              <Flame className="size-3" aria-hidden />
                              Хит
                            </Badge>
                          ) : null}
                          <Badge variant={tariff.active ? 'secondary' : 'muted'}>
                            {tariff.active ? 'Активен' : 'Скрыт'}
                          </Badge>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-lg font-extrabold text-ink tabular-nums">
                          {formatPrice(tariff.price)}
                        </p>
                        {tariff.oldPrice !== null && tariff.oldPrice > tariff.price ? (
                          <p className="text-xs font-medium text-ink-muted line-through tabular-nums">
                            {formatPrice(tariff.oldPrice)}
                          </p>
                        ) : null}
                        <p className="text-[11px] text-ink-muted">/ мес</p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="outline">eSIM или салон</Badge>
                      <Badge variant="muted">
                        {tariff.packages.length}{' '}
                        {pluralizeRu(tariff.packages.length, ['пакет', 'пакета', 'пакетов'])}
                      </Badge>
                      {tariff.categories.map((category) => (
                        <Badge key={category} variant="secondary">
                          {TARIFF_CATEGORY_LABELS[category]}
                        </Badge>
                      ))}
                    </div>

                    <ul className="mt-3 flex-1 space-y-1.5">
                      {tariff.packages.slice(0, 2).map((pkg) => (
                        <li
                          key={pkg.id}
                          className="rounded-lg bg-canvas/70 px-2.5 py-1.5 text-xs text-ink-soft"
                        >
                          <span className="font-semibold text-ink">{pkg.title}</span>
                          <span className="text-ink-muted"> — {packageSummary(pkg)}</span>
                          {pkg.priceAddon ? (
                            <span className="ml-1 font-semibold text-brand-700">
                              +{formatPrice(pkg.priceAddon)}
                            </span>
                          ) : null}
                        </li>
                      ))}
                      {tariff.packages.length > 2 ? (
                        <li className="px-2.5 text-xs font-medium text-ink-muted">
                          и ещё {tariff.packages.length - 2}{' '}
                          {pluralizeRu(tariff.packages.length - 2, ['пакет', 'пакета', 'пакетов'])}
                        </li>
                      ) : null}
                    </ul>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                      <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap text-xs font-medium text-ink-muted">
                        <Switch
                          checked={tariff.active}
                          disabled={pendingToggleId === tariff.id}
                          onCheckedChange={() => void handleToggle(tariff)}
                          aria-label={
                            tariff.active
                              ? `Скрыть тариф ${tariff.name}`
                              : `Опубликовать тариф ${tariff.name}`
                          }
                        />
                        {tariff.active ? 'На витрине' : 'Скрыт'}
                      </label>
                      <div className="flex shrink-0 items-center gap-1">
                        <Link
                          to={`/admin/tariffs/${tariff.id}`}
                          className={buttonVariants({ variant: 'outline', size: 'sm' })}
                          aria-label={`Редактировать тариф ${tariff.name}`}
                        >
                          <Pencil className="size-4" aria-hidden />
                          Изменить
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                          aria-label={`Удалить тариф ${tariff.name}`}
                          onClick={() => setPendingDelete(tariff)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <Check className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
            Пакеты и цены меняются в редакторе тарифа. Неактивные тарифы не видны в каталоге витрины,
            но остаются в админке.
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Удалить тариф?"
        description={
          pendingDelete
            ? `Тариф «${pendingDelete.name}» исчезнет с витрины. Его карточка и пакеты будут удалены безвозвратно.`
            : ''
        }
        confirmLabel="Удалить тариф"
        onConfirm={() => {
          if (pendingDelete) void handleDelete(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
