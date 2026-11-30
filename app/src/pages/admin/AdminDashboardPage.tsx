import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Banknote,
  Database,
  Plus,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAppSelector } from '@/app/hooks';
import { selectNumbers } from '@/features/numbers/numbersSlice';
import { selectTariffs } from '@/features/tariffs/tariffsSlice';
import { selectOrders } from '@/features/orders/ordersSlice';
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminStatCard,
} from '@/features/admin/components';
import { DASHBOARD_RECENT_ORDERS } from '@/features/admin/constants';
import { resolveOrderLines } from '@/features/admin/orderItems';
import { formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

/** «Обзор»: счётчики, последние заказы и быстрые действия. */
export default function AdminDashboardPage() {
  const numbers = useAppSelector(selectNumbers);
  const tariffs = useAppSelector(selectTariffs);
  const orders = useAppSelector(selectOrders);
  const reduceMotion = useReducedMotion();

  const activeNumbersCount = numbers.filter((numberDoc) => numberDoc.active).length;
  const activeTariffsCount = tariffs.filter((tariff) => tariff.active).length;
  const popularTariffsCount = tariffs.filter((tariff) => tariff.popular).length;

  const ordersTotal = orders.reduce((sum, order) => sum + order.total, 0);
  const averageOrder = orders.length > 0 ? ordersTotal / orders.length : 0;
  const recentOrders = orders.slice(0, DASHBOARD_RECENT_ORDERS);

  return (
    <div>
      <AdminPageHeader
        title="Обзор"
        description="Коротко о том, что сейчас в каталоге и магазине. Данные общие с витриной — изменения видны сразу."
      >
        <Link to="/admin/numbers/new" className={buttonVariants({ variant: 'primary', size: 'md' })}>
          <Plus className="size-4" aria-hidden />
          Добавить номер
        </Link>
        <Link
          to="/admin/tariffs/new"
          className={buttonVariants({ variant: 'outline', size: 'md' })}
        >
          <Plus className="size-4" aria-hidden />
          Добавить тариф
        </Link>
      </AdminPageHeader>

      <section aria-label="Счётчики" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          icon={Smartphone}
          label="Номера"
          value={numbers.length}
          hint={`${activeNumbersCount} активных · ${pluralizeRu(numbers.length, ['позиция', 'позиции', 'позиций'])}`}
          index={0}
        />
        <AdminStatCard
          icon={Zap}
          label="Тарифы"
          value={tariffs.length}
          hint={`${activeTariffsCount} активных · ${popularTariffsCount} «хитов»`}
          index={1}
        />
        <AdminStatCard
          icon={ShoppingBag}
          label="Заказы"
          value={orders.length}
          hint={
            orders.length > 0
              ? `Средний чек ${formatPrice(averageOrder)}`
              : 'Пока ни одного заказа'
          }
          index={2}
        />
        <AdminStatCard
          icon={Wallet}
          label="Сумма заказов"
          value={formatPrice(ordersTotal)}
          hint="Суммарно по всем оформленным заказам"
          index={3}
        />
      </section>

      <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card className="h-full">
            <CardHeader className="flex-row items-start justify-between gap-3 pb-4">
              <div>
                <CardTitle>Последние заказы</CardTitle>
                <CardDescription>Свежие покупки с витрины.</CardDescription>
              </div>
              <Link
                to="/admin/orders"
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                Все заказы
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 ? (
                <AdminEmptyState
                  icon={ShoppingBag}
                  title="Заказов пока нет"
                  description="Оформите заказ на витрине — он сразу появится здесь."
                  className="py-8"
                >
                  <Link to="/numbers" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    Перейти в каталог
                  </Link>
                </AdminEmptyState>
              ) : (
                <ul className="divide-y divide-line">
                  {recentOrders.map((order) => {
                    const lines = resolveOrderLines(order, numbers, tariffs);
                    const itemsCount = lines.reduce((sum, line) => sum + line.qty, 0);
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
                                {order.id.slice(0, 14)}
                              </span>
                            </p>
                            <p className="truncate text-xs text-ink-muted">
                              {formatDateTime(order.createdAt)} ·{' '}
                              {itemsCount} {pluralizeRu(itemsCount, ['позиция', 'позиции', 'позиций'])}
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

        <div className="flex flex-col gap-4">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.16 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Быстрые действия</CardTitle>
                <CardDescription>Самые частые задачи админки.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link
                  to="/admin/numbers/new"
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Smartphone className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">Новый номер</span>
                    <span className="block text-xs text-ink-muted">Категория, скидка, формат</span>
                  </span>
                  <Plus className="size-4 shrink-0 text-ink-muted" aria-hidden />
                </Link>
                <Link
                  to="/admin/tariffs/new"
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Zap className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">Новый тариф</span>
                    <span className="block text-xs text-ink-muted">Пакеты, форматы, цена</span>
                  </span>
                  <Plus className="size-4 shrink-0 text-ink-muted" aria-hidden />
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.22 }}
          >
            <Card className="bg-gradient-to-br from-brand-50 to-surface">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    <Sparkles className="size-3" aria-hidden />
                    Демо
                  </Badge>
                </div>
                <CardTitle>Как хранятся данные</CardTitle>
                <CardDescription>
                  Сервера нет: номера, тарифы и заказы лежат в localStorage браузера (
                  <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11px] text-brand-800">
                    megaton:v1
                  </code>
                  ). Изменения в админке сразу видны на витрине.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 text-xs font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-2.5 py-1.5">
                  <Database className="size-3.5" aria-hidden />
                  localStorage
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-2.5 py-1.5">
                  <Banknote className="size-3.5" aria-hidden />
                  Без бэкенда
                </span>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
