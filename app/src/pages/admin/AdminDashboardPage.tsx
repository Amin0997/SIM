import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, History, Plus, ShoppingBag, Smartphone, Wallet, Zap } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveNumbers, useActiveTariffs, useAllNumbers, useAllTariffs, useOrders } from '@/api/hooks';
import { selectIsAuthenticated } from '@/features/session/sessionSlice';
import { useAppSelector } from '@/app/hooks';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminStatCard,
} from '@/features/admin/components';
import { DASHBOARD_RECENT_ORDERS } from '@/features/admin/constants';
import { orderPositionsCount } from '@/features/admin/orderItems';
import { formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

/** «Обзор»: счётчики и последние новые заказы с сервера. */
export default function AdminDashboardPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const numbers = useAllNumbers();
  const tariffs = useAllTariffs();
  const activeNumbers = useActiveNumbers();
  const activeTariffs = useActiveTariffs();
  const orders = useOrders(isAuthenticated, 'all');
  const reduceMotion = useReducedMotion();

  const numbersError = numbers.isError || activeNumbers.isError;
  const tariffsError = tariffs.isError || activeTariffs.isError;

  const activeNumbersCount = activeNumbers.items.length;
  const popularTariffsCount = tariffs.items.filter((tariff) => tariff.popular).length;

  const newOrders = orders.items.filter((order) => order.status !== 'completed');
  const completedOrders = orders.items.filter((order) => order.status === 'completed');
  const ordersTotal = orders.items.reduce((sum, order) => sum + order.total, 0);
  const completedTotal = completedOrders.reduce((sum, order) => sum + order.total, 0);
  const averageOrder = orders.items.length > 0 ? ordersTotal / orders.items.length : 0;
  const recentOrders = newOrders.slice(0, DASHBOARD_RECENT_ORDERS);

  const statsLoading = numbers.isLoading || tariffs.isLoading || orders.isLoading;
  const statsFailed = (numbersError || tariffsError) && numbers.isLoading === false;

  return (
    <div>
      <AdminPageHeader
        title="Обзор"
        description="Коротко о том, что сейчас в каталоге и магазине. Данные приходят с сервера — изменения из админки сразу видны на витрине."
      >
        <Link to="/admin/numbers/new" className={buttonVariants({ variant: 'primary', size: 'md' })}>
          <Plus className="size-4" aria-hidden />
          Добавить номер
        </Link>
        <Link to="/admin/tariffs/new" className={buttonVariants({ variant: 'outline', size: 'md' })}>
          <Plus className="size-4" aria-hidden />
          Добавить тариф
        </Link>
      </AdminPageHeader>

      {statsFailed && numbers.items.length === 0 && tariffs.items.length === 0 ? (
        <AdminErrorState
          title="Сервер недоступен"
          message={numbers.errorMessage ?? tariffs.errorMessage ?? 'Не удалось загрузить каталог.'}
          onRetry={() => {
            numbers.refetch();
            tariffs.refetch();
            activeNumbers.refetch();
            activeTariffs.refetch();
          }}
          isRetrying={numbers.isFetching || tariffs.isFetching}
        />
      ) : null}

      <section aria-label="Счётчики" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statsLoading ? (
          Array.from({ length: 4 }, (_, index) => (
            <Card key={index} className="flex items-start gap-3.5 p-4 sm:p-5">
              <Skeleton className="size-11 shrink-0" />
              <div className="w-full space-y-2">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-6 w-16 rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
            </Card>
          ))
        ) : (
          <>
            <AdminStatCard
              icon={Smartphone}
              label="Номера"
              value={numbers.items.length}
              hint={`${activeNumbersCount} активных · ${pluralizeRu(numbers.items.length, ['позиция', 'позиции', 'позиций'])}`}
              index={0}
            />
            <AdminStatCard
              icon={Zap}
              label="Тарифы"
              value={tariffs.items.length}
              hint={`${activeTariffs.items.length} активных · ${popularTariffsCount} «хитов»`}
              index={1}
            />
            <AdminStatCard
              icon={ShoppingBag}
              label="Новые заказы"
              value={newOrders.length}
              hint={
                newOrders.length > 0
                  ? `Средний чек ${formatPrice(averageOrder)} · в истории ${completedOrders.length}`
                  : 'Пока ни одного нового заказа'
              }
              index={2}
            />
            <AdminStatCard
              icon={Wallet}
              label="Сумма заказов"
              value={formatPrice(ordersTotal)}
              hint={
                completedOrders.length > 0
                  ? `В истории: ${completedOrders.length} на ${formatPrice(completedTotal)}`
                  : 'Суммарно по всем оформленным заказам'
              }
              index={3}
            />
          </>
        )}
      </section>

      <div className="mt-5">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 pb-4">
              <div>
                <CardTitle>Последние заказы</CardTitle>
                <CardDescription>
                  Новые покупки с витрины — после завершения они уходят в историю.
                </CardDescription>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <Link
                  to="/admin/orders"
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  Все заказы
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  to="/admin/history"
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg text-sm font-semibold text-ink-muted transition-colors hover:text-brand-700"
                >
                  <History className="size-4" aria-hidden />
                  История
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {orders.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Skeleton className="size-10 shrink-0 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48 max-w-full rounded-md" />
                        <Skeleton className="h-3 w-32 rounded-md" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded-md" />
                    </div>
                  ))}
                </div>
              ) : orders.isError ? (
                <AdminErrorState
                  className="py-8"
                  title="Не удалось загрузить заказы"
                  message={orders.errorMessage ?? 'Попробуйте повторить запрос.'}
                  onRetry={orders.refetch}
                  isRetrying={orders.isFetching}
                />
              ) : recentOrders.length === 0 ? (
                <AdminEmptyState
                  icon={ShoppingBag}
                  title="Новых заказов нет"
                  description="Оформите заказ на витрине — он сразу появится здесь. Завершённые заказы смотрите в «Истории»."
                  className="py-8"
                >
                  <Link to="/numbers" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    Перейти в каталог
                  </Link>
                  <Link to="/admin/history" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    <History className="size-4" aria-hidden />
                    История
                  </Link>
                </AdminEmptyState>
              ) : (
                <ul className="divide-y divide-line">
                  {recentOrders.map((order) => {
                    const itemsCount = orderPositionsCount(order);
                    return (
                      <li key={order.id}>
                        <Link
                          to="/admin/orders"
                          className="flex min-h-14 items-center gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-canvas"
                        >
                          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                            <ShoppingBag className="size-4" aria-hidden />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-ink">
                              {order.customer.name || 'Без имени'}
                              <span className="ml-2 font-mono text-xs font-medium text-ink-muted">
                                {order.id}
                              </span>
                            </p>
                            <p className="truncate text-xs text-ink-muted">
                              {formatDateTime(order.createdAt)} · {itemsCount}{' '}
                              {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-extrabold text-ink tabular-nums">
                            {formatPrice(order.total)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <p className="mt-4">
        <Button variant="ghost" size="sm" onClick={() => orders.refetch()} disabled={orders.isFetching}>
          Обновить данные
        </Button>
      </p>
    </div>
  );
}
