import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Mail, MapPin, Phone, ShoppingBag, Trash2 } from 'lucide-react';
import type { Order } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui';
import { useDeleteOrderMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useOrders } from '@/api/hooks';
import { selectIsAuthenticated } from '@/features/session/sessionSlice';
import { useAppSelector } from '@/app/hooks';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  ConfirmDialog,
} from '@/features/admin/components';
import { orderPositionsCount, resolveOrderLines } from '@/features/admin/orderItems';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

/** Заказы с сервера: таблица, раскрытие деталей, удаление с подтверждением. */
export default function AdminOrdersPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const orders = useOrders(isAuthenticated);
  const [deleteOrder] = useDeleteOrderMutation();
  const reduceMotion = useReducedMotion();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Order | null>(null);

  const ordersTotal = orders.items.reduce((sum, order) => sum + order.total, 0);

  function toggleExpanded(orderId: string) {
    setExpandedId((current) => (current === orderId ? null : orderId));
  }

  async function handleDelete(order: Order) {
    try {
      await deleteOrder(order.id).unwrap();
      toast.success(`Заказ ${order.id} удалён`);
      if (expandedId === order.id) setExpandedId(null);
    } catch (error) {
      toast.error('Не удалось удалить заказ', { description: queryErrorMessage(error as never) });
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Заказы"
        description={
          orders.items.length > 0
            ? `${orders.items.length} ${pluralizeRu(orders.items.length, ['заказ', 'заказа', 'заказов'])} на сумму ${formatPrice(ordersTotal)}. Заказы приходят с витрины и хранятся на сервере.`
            : 'Здесь появятся заказы, оформленные на витрине. Сервер считает цены и суммы сам.'
        }
      >
        <Button variant="outline" onClick={orders.refetch} disabled={orders.isFetching}>
          {orders.isFetching ? 'Обновляем…' : 'Обновить'}
        </Button>
        <Link to="/numbers" className={buttonVariants({ variant: 'outline' })}>
          Открыть витрину
        </Link>
      </AdminPageHeader>

      {orders.isError ? (
        <AdminErrorState
          title="Не удалось загрузить заказы"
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
          icon={ShoppingBag}
          title="Заказов пока нет"
          description="Оформите заказ на витрине — он сразу появится здесь, потому что сайт и админка работают с одним API."
        >
          <Link to="/numbers" className={buttonVariants({ size: 'sm' })}>
            Перейти в каталог номеров
          </Link>
          <Link to="/tariffs" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Смотреть тарифы
          </Link>
        </AdminEmptyState>
      ) : (
        <>
          {/* Таблица (xl+) */}
          <Card className="hidden overflow-hidden xl:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                    <th scope="col" className="px-4 py-3">Заказ</th>
                    <th scope="col" className="px-3 py-3">Покупатель</th>
                    <th scope="col" className="px-3 py-3">Состав</th>
                    <th scope="col" className="px-3 py-3 text-right">Сумма</th>
                    <th scope="col" className="px-3 py-3">Получение</th>
                    <th scope="col" className="px-4 py-3 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.items.map((order, index) => {
                    const lines = resolveOrderLines(order);
                    const itemsCount = orderPositionsCount(order);
                    const expanded = expandedId === order.id;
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
                          <p className="font-mono text-sm font-bold text-ink">{order.id}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {formatDateTime(order.createdAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-ink">{order.customer.name || '—'}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {order.customer.phone || '—'}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="max-w-[240px] truncate text-ink-soft">
                            {lines.map((line) => `${line.title} ×${line.qty}`).join(', ')}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {itemsCount}{' '}
                            {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])} ·{' '}
                            {order.customer.city || 'город не указан'}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-right font-extrabold text-ink tabular-nums">
                          {formatPrice(order.total)}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="outline">{DELIVERY_LABELS[order.customer.delivery]}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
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
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                              aria-label={`Удалить заказ ${order.id}`}
                              onClick={() => setPendingDelete(order)}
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
            {/* Детали выбранного заказа (desktop) */}
            {orders.items.map((order) => {
              if (expandedId !== order.id) return null;
              const lines = resolveOrderLines(order);
              return (
                <div key={`details-${order.id}`} className="border-t border-line bg-canvas/50 p-4">
                  <OrderDetails order={order} lines={lines} />
                </div>
              );
            })}
          </Card>

          {/* Карточки (mobile/tablet) */}
          <ul className="space-y-3 xl:hidden">
            {orders.items.map((order, index) => {
              const lines = resolveOrderLines(order);
              const itemsCount = orderPositionsCount(order);
              const expanded = expandedId === order.id;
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
                        <p className="mt-1 text-xs text-ink-muted">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                      <p className="shrink-0 text-lg font-extrabold text-ink tabular-nums">
                        {formatPrice(order.total)}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="text-sm">
                        <p className="font-semibold text-ink">{order.customer.name || 'Без имени'}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {order.customer.phone || '—'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{DELIVERY_LABELS[order.customer.delivery]}</Badge>
                        <Badge variant="muted">
                          {itemsCount}{' '}
                          {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])}
                        </Badge>
                        <Badge variant="muted">{order.customer.city || 'Город не указан'}</Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted">
                        {lines.map((line) => `${line.title} ×${line.qty}`).join(', ')}
                      </p>
                      <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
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
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                          aria-label={`Удалить заказ ${order.id}`}
                          onClick={() => setPendingDelete(order)}
                        >
                          <Trash2 className="size-4" aria-hidden />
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
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Удалить заказ?"
        description={
          pendingDelete
            ? `Заказ ${pendingDelete.id} на сумму ${formatPrice(pendingDelete.total)} будет удалён с сервера. Действие нельзя отменить.`
            : ''
        }
        confirmLabel="Удалить заказ"
        onConfirm={() => {
          if (pendingDelete) void handleDelete(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}

interface OrderDetailsProps {
  order: Order;
  lines: ReturnType<typeof resolveOrderLines>;
  compact?: boolean;
}

function OrderDetails({ order, lines, compact = false }: OrderDetailsProps) {
  return (
    <div className={compact ? 'space-y-2' : 'grid gap-4 lg:grid-cols-[1.2fr_1fr]'}>
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Состав заказа</p>
        <ul className="space-y-1.5">
          {lines.map((line) => (
            <li
              key={line.key}
              className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{line.title}</span>
                <span className="block text-xs text-ink-muted">
                  {line.subtitle} · {line.qty} шт.
                </span>
              </span>
              <span className="shrink-0 font-semibold text-ink tabular-nums">
                {formatPrice(line.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs font-semibold text-ink-soft">
          Итого: <span className="tabular-nums">{formatPrice(order.total)}</span>
        </p>
      </div>
      <div className="space-y-2 text-sm">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
          Покупатель и получение
        </p>
        <p className="font-semibold text-ink">{order.customer.name || 'Без имени'}</p>
        <p className="flex items-center gap-2 text-ink-soft">
          <Phone className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.phone || '—'}
        </p>
        <p className="flex items-center gap-2 break-all text-ink-soft">
          <Mail className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.email || '—'}
        </p>
        <p className="flex items-center gap-2 text-ink-soft">
          <MapPin className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.city || 'Город не указан'} · {DELIVERY_LABELS[order.customer.delivery]}
        </p>
        <p className="pt-1 font-mono text-[11px] text-ink-muted">ID: {order.id}</p>
      </div>
    </div>
  );
}
