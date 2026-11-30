import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, History, ShoppingBag, Trash2 } from 'lucide-react';
import type { Order } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui';
import { useCompleteOrderMutation, useDeleteOrderMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useOrders } from '@/api/hooks';
import { selectIsAuthenticated } from '@/features/session/sessionSlice';
import { useAppSelector } from '@/app/hooks';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  ConfirmDialog,
  OrderDetails,
} from '@/features/admin/components';
import { PREFERRED_CONTACT_LABELS } from '@/features/admin/constants';
import { orderPositionsCount, resolveOrderLines } from '@/features/admin/orderItems';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

/**
 * «Заказы»: только НОВЫЕ заказы с сервера. Завершённые уходят в «Историю»,
 * поэтому здесь есть кнопка «Завершить заказ» с подтверждением.
 */
export default function AdminOrdersPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const orders = useOrders(isAuthenticated, 'new');
  const [deleteOrder] = useDeleteOrderMutation();
  const [completeOrder] = useCompleteOrderMutation();
  const reduceMotion = useReducedMotion();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Order | null>(null);
  const [pendingComplete, setPendingComplete] = useState<Order | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);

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

  async function handleComplete(order: Order) {
    setCompletingId(order.id);
    try {
      await completeOrder(order.id).unwrap();
      toast.success(`Заказ ${order.id} завершён`, {
        description: 'Заказ перенесён в «Историю заказов» и сохранён на сервере.',
      });
      if (expandedId === order.id) setExpandedId(null);
    } catch (error) {
      toast.error('Не удалось завершить заказ', {
        description: queryErrorMessage(error as never, 'Сервер не подтвердил завершение заказа'),
      });
    } finally {
      setCompletingId(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Заказы"
        description={
          orders.items.length > 0
            ? `${orders.items.length} ${pluralizeRu(orders.items.length, ['новый заказ', 'новых заказа', 'новых заказов'])} на сумму ${formatPrice(ordersTotal)}. Завершите заказ — он переедет в «Историю».`
            : 'Здесь появляются новые заказы с витрины. Завершённые заказы хранятся в «Истории».'
        }
      >
        <Button variant="outline" onClick={orders.refetch} disabled={orders.isFetching}>
          {orders.isFetching ? 'Обновляем…' : 'Обновить'}
        </Button>
        <Link to="/admin/history" className={buttonVariants({ variant: 'outline' })}>
          <History className="size-4" aria-hidden />
          История
        </Link>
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
          title="Новых заказов нет"
          description="Оформите заказ на витрине — он сразу появится здесь. Завершённые заказы не теряются: они лежат в «Истории»."
        >
          <Link to="/numbers" className={buttonVariants({ size: 'sm' })}>
            Перейти в каталог номеров
          </Link>
          <Link to="/admin/history" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <History className="size-4" aria-hidden />
            Открыть историю
          </Link>
        </AdminEmptyState>
      ) : (
        <>
          {/* Таблица (xl+) */}
          <Card className="hidden overflow-hidden xl:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left text-sm">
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
                            <p className="font-mono text-sm font-bold text-ink">{order.id}</p>
                            <Badge variant="muted" size="sm">
                              Новый
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {formatDateTime(order.createdAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-ink">{order.customer.name || '—'}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {order.customer.phone || '—'}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">Связь: {contact}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="max-w-[220px] truncate text-ink-soft">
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
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              aria-label={`Завершить заказ ${order.id}`}
                              disabled={completingId === order.id}
                              onClick={() => setPendingComplete(order)}
                            >
                              <Check className="size-4" aria-hidden />
                              {completingId === order.id ? 'Завершаем…' : 'Завершить заказ'}
                            </Button>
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
                        <div className="flex items-center gap-2">
                          <CardTitle className="font-mono text-base">{order.id}</CardTitle>
                          <Badge variant="muted" size="sm">
                            Новый
                          </Badge>
                        </div>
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
                        <Badge variant="outline">Связь: {contact}</Badge>
                        <Badge variant="muted">
                          {itemsCount}{' '}
                          {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])}
                        </Badge>
                        <Badge variant="muted">{order.customer.city || 'Город не указан'}</Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted">
                        {lines.map((line) => `${line.title} ×${line.qty}`).join(', ')}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Завершить заказ ${order.id}`}
                          disabled={completingId === order.id}
                          onClick={() => setPendingComplete(order)}
                        >
                          <Check className="size-4" aria-hidden />
                          {completingId === order.id ? 'Завершаем…' : 'Завершить заказ'}
                        </Button>
                        <div className="flex items-center gap-1">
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
        open={pendingComplete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingComplete(null);
        }}
        title="Завершить заказ?"
        description={
          pendingComplete
            ? `Заказ ${pendingComplete.id} на сумму ${formatPrice(pendingComplete.total)} будет завершён и перемещён в «Историю заказов». Покупатель: ${pendingComplete.customer.name || 'без имени'}.`
            : ''
        }
        confirmLabel="Завершить заказ"
        danger={false}
        onConfirm={() => {
          if (pendingComplete) void handleComplete(pendingComplete);
          setPendingComplete(null);
        }}
      />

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
