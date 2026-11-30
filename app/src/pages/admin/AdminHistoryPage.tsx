import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, ChevronDown, History, Search, SearchX, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrders } from '@/api/hooks';
import { selectIsAuthenticated } from '@/features/session/sessionSlice';
import { useAppSelector } from '@/app/hooks';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  OrderDetails,
} from '@/features/admin/components';
import { PREFERRED_CONTACT_LABELS } from '@/features/admin/constants';
import { orderPositionsCount, resolveOrderLines } from '@/features/admin/orderItems';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

/** Локальная дата ISO-строки в формате YYYY-MM-DD (для сравнения с input[type=date]). */
function localDateKey(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * «История заказов»: завершённые заказы с сервера (status='completed').
 * Поиск по номеру/покупателю/составу + фильтр по дате завершения.
 */
export default function AdminHistoryPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const orders = useOrders(isAuthenticated, 'completed');
  const reduceMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const historyTotal = orders.items.reduce((sum, order) => sum + order.total, 0);
  const averageOrder = orders.items.length > 0 ? historyTotal / orders.items.length : 0;

  const normalizedQuery = query.trim().toLowerCase();
  const filtersActive = normalizedQuery !== '' || dateFrom !== '' || dateTo !== '';

  const visibleOrders = useMemo(
    () =>
      orders.items.filter((order) => {
        if (normalizedQuery) {
          const haystack = [
            order.id,
            order.customer.name,
            order.customer.phone,
            order.customer.email,
            order.customer.city,
            ...order.items.map((item) => item.title),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        const key = localDateKey(order.completedAt ?? order.createdAt);
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
        return true;
      }),
    [orders.items, normalizedQuery, dateFrom, dateTo],
  );

  function resetFilters() {
    setQuery('');
    setDateFrom('');
    setDateTo('');
  }

  function toggleExpanded(orderId: string) {
    setExpandedId((current) => (current === orderId ? null : orderId));
  }

  return (
    <div>
      <AdminPageHeader
        title="История заказов"
        description={
          orders.items.length > 0
            ? `${orders.items.length} ${pluralizeRu(orders.items.length, ['завершённый заказ', 'завершённых заказа', 'завершённых заказов'])} на сумму ${formatPrice(historyTotal)} · средний чек ${formatPrice(averageOrder)}. Данные хранятся на сервере.`
            : 'Здесь хранятся завершённые заказы. Завершите заказ в разделе «Заказы» — он появится в истории и сохранится на сервере.'
        }
      >
        <Button variant="outline" onClick={orders.refetch} disabled={orders.isFetching}>
          {orders.isFetching ? 'Обновляем…' : 'Обновить'}
        </Button>
        <Link to="/admin/orders" className={buttonVariants({ variant: 'outline' })}>
          <ShoppingBag className="size-4" aria-hidden />
          Новые заказы
        </Link>
      </AdminPageHeader>

      {orders.isError ? (
        <AdminErrorState
          title="Не удалось загрузить историю заказов"
          message={orders.errorMessage ?? 'Сервер недоступен.'}
          onRetry={orders.refetch}
          isRetrying={orders.isFetching}
        />
      ) : orders.isLoading ? (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-12 w-24 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                <Skeleton className="h-3 w-28 rounded-md" />
              </div>
              <Skeleton className="h-6 w-20 rounded-pill" />
            </div>
          ))}
        </Card>
      ) : orders.items.length === 0 ? (
        <AdminEmptyState
          icon={History}
          title="История пока пуста"
          description="Завершите первый заказ в разделе «Заказы» — он переместится сюда и сохранится на сервере даже после перезагрузки."
        >
          <Link to="/admin/orders" className={buttonVariants({ size: 'sm' })}>
            <ShoppingBag className="size-4" aria-hidden />
            Перейти к заказам
          </Link>
          <Link to="/numbers" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Открыть витрину
          </Link>
        </AdminEmptyState>
      ) : (
        <>
          {/* Поиск и фильтр по дате завершения */}
          <Card className="mb-4 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_190px_190px_auto] xl:items-end">
              <div className="sm:col-span-2 xl:col-span-1">
                <label htmlFor="history-search" className="mb-1.5 block text-sm font-semibold text-ink">
                  Поиск по истории
                </label>
                <Input
                  id="history-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Номер заказа, имя, телефон или e-mail"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="history-date-from" className="mb-1.5 block text-sm font-semibold text-ink">
                  Завершён с
                </label>
                <Input
                  id="history-date-from"
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(event) => setDateFrom(event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="history-date-to" className="mb-1.5 block text-sm font-semibold text-ink">
                  По
                </label>
                <Input
                  id="history-date-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(event) => setDateTo(event.target.value)}
                />
              </div>
              <Button
                variant="outline"
                onClick={resetFilters}
                disabled={!filtersActive}
                className="w-full xl:w-auto"
              >
                Сбросить фильтры
              </Button>
            </div>
            <p className="mt-3 text-xs text-ink-muted" role="status">
              {filtersActive
                ? `Найдено ${visibleOrders.length} из ${orders.items.length}`
                : `Всего в истории: ${orders.items.length}`}
            </p>
          </Card>

          {visibleOrders.length === 0 ? (
            <AdminEmptyState
              icon={SearchX}
              title="Ничего не найдено"
              description="Попробуйте изменить текст поиска или диапазон дат завершения."
            >
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            </AdminEmptyState>
          ) : (
            <>
              {/* Таблица (xl+) */}
              <Card className="hidden overflow-hidden xl:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-canvas/60 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                        <th scope="col" className="px-4 py-3">Завершён</th>
                        <th scope="col" className="px-3 py-3">Заказ</th>
                        <th scope="col" className="px-3 py-3">Покупатель</th>
                        <th scope="col" className="px-3 py-3">Состав</th>
                        <th scope="col" className="px-3 py-3 text-right">Сумма</th>
                        <th scope="col" className="px-4 py-3 text-right">Детали</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrders.map((order, index) => {
                        const lines = resolveOrderLines(order);
                        const itemsCount = orderPositionsCount(order);
                        const expanded = expandedId === order.id;
                        const contact = PREFERRED_CONTACT_LABELS[order.customer.preferredContact ?? 'call'];
                        return (
                          <motion.tr
                            key={order.id}
                            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(index, 12) * 0.02,
                              ease: 'easeOut',
                            }}
                            className="border-b border-line/70 align-top transition-colors last:border-b-0 hover:bg-canvas/50"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <CalendarCheck className="size-4 shrink-0 text-brand-600" aria-hidden />
                                <p className="font-semibold text-ink">
                                  {order.completedAt ? formatDateTime(order.completedAt) : '—'}
                                </p>
                              </div>
                              <Badge variant="mint" size="sm" className="mt-1.5">
                                Завершён
                              </Badge>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-mono text-sm font-bold text-ink">{order.id}</p>
                              <p className="mt-0.5 text-xs text-ink-muted">
                                Создан {formatDateTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-ink">
                                {order.customer.name || 'Без имени'}
                              </p>
                              <p className="text-xs text-ink-muted tabular-nums">
                                {order.customer.phone || '—'}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-muted">Связь: {contact}</p>
                            </td>
                            <td className="px-3 py-3">
                              <p className="max-w-[220px] truncate text-ink-soft">
                                {lines.map((line) => `${line.title} ×${line.qty}`).join(', ')}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge variant="outline" size="sm">
                                  {DELIVERY_LABELS[order.customer.delivery]}
                                </Badge>
                                <span className="text-xs text-ink-muted">
                                  {itemsCount}{' '}
                                  {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])} ·{' '}
                                  {order.customer.city || 'город не указан'}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-extrabold text-ink tabular-nums">
                              {formatPrice(order.total)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={
                                    expanded
                                      ? `Свернуть детали заказа ${order.id}`
                                      : `Показать детали заказа ${order.id}`
                                  }
                                  aria-expanded={expanded}
                                  onClick={() => toggleExpanded(order.id)}
                                >
                                  <ChevronDown
                                    className={
                                      expanded
                                        ? 'size-4 rotate-180 transition-transform'
                                        : 'size-4 transition-transform'
                                    }
                                    aria-hidden
                                  />
                                </Button>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Детали выбранного заказа (desktop) */}
                {visibleOrders.map((order) => {
                  if (expandedId !== order.id) return null;
                  return (
                    <div key={`details-${order.id}`} className="border-t border-line bg-canvas/50 p-4">
                      <OrderDetails order={order} lines={resolveOrderLines(order)} />
                    </div>
                  );
                })}
              </Card>

              {/* Карточки (mobile/tablet) */}
              <ul className="space-y-3 xl:hidden">
                {visibleOrders.map((order, index) => {
                  const lines = resolveOrderLines(order);
                  const itemsCount = orderPositionsCount(order);
                  const expanded = expandedId === order.id;
                  const contact = PREFERRED_CONTACT_LABELS[order.customer.preferredContact ?? 'call'];
                  return (
                    <motion.li
                      key={order.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(index, 12) * 0.02,
                        ease: 'easeOut',
                      }}
                    >
                      <Card>
                        <CardHeader className="flex-row items-start justify-between gap-3 pb-3">
                          <div>
                            <CardTitle className="font-mono text-base">{order.id}</CardTitle>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                              <CalendarCheck className="size-3.5 shrink-0 text-brand-600" aria-hidden />
                              {order.completedAt ? formatDateTime(order.completedAt) : '—'}
                            </p>
                          </div>
                          <p className="shrink-0 text-lg font-extrabold text-ink tabular-nums">
                            {formatPrice(order.total)}
                          </p>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="text-sm">
                            <p className="font-semibold text-ink">
                              {order.customer.name || 'Без имени'}
                            </p>
                            <p className="text-xs text-ink-muted tabular-nums">
                              {order.customer.phone || '—'}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="mint">Завершён</Badge>
                            <Badge variant="outline">{DELIVERY_LABELS[order.customer.delivery]}</Badge>
                            <Badge variant="outline">Связь: {contact}</Badge>
                            <Badge variant="muted">
                              {itemsCount}{' '}
                              {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])}
                            </Badge>
                          </div>
                          <p className="text-xs leading-relaxed text-ink-muted">
                            {lines.map((line) => `${line.title} ×${line.qty}`).join(', ')}
                          </p>
                          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                            <p className="text-xs text-ink-muted">
                              Создан {formatDateTime(order.createdAt)}
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              aria-expanded={expanded}
                              onClick={() => toggleExpanded(order.id)}
                            >
                              <ChevronDown
                                className={expanded ? 'size-4 rotate-180' : 'size-4'}
                                aria-hidden
                              />
                              {expanded ? 'Скрыть детали' : 'Детали'}
                            </Button>
                          </div>
                          {expanded ? (
                            <div className="rounded-xl border border-line bg-canvas/70 p-3">
                              <OrderDetails order={order} lines={lines} compact />
                            </div>
                          ) : null}
                        </CardContent>
                      </Card>
                    </motion.li>
                  );
                })}
              </ul>

              <p className="mt-4 text-xs text-ink-muted">
                <Search className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                Показано {visibleOrders.length}{' '}
                {pluralizeRu(visibleOrders.length, ['заказ', 'заказа', 'заказов'])}. Завершённые
                заказы хранятся на сервере и не пропадают после перезагрузки.
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
