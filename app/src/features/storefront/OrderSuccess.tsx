import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  Home,
  Mail,
  MapPin,
  QrCode,
  ShoppingBag,
  Store,
} from 'lucide-react';
import type { Order } from '@/types';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Section } from '@/components/site/Section';
import { Reveal } from '@/components/site/motion';
import { useAppSelector } from '@/app/hooks';
import { selectNumbers } from '@/features/numbers/numbersSlice';
import { selectTariffs } from '@/features/tariffs/tariffsSlice';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { cn, formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

interface OrderSuccessProps {
  order: Order;
}

/** Экран успешного оформления заказа. */
export function OrderSuccess({ order }: OrderSuccessProps) {
  const reduce = useReducedMotion();
  const numbers = useAppSelector(selectNumbers);
  const tariffs = useAppSelector(selectTariffs);
  const isEsim = order.customer.delivery === 'eSIM';

  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const hasTariff = order.items.some((item) => item.kind === 'tariff');

  const composedItems = order.items
    .map((item) => {
      if (item.kind === 'number') {
        const number = numbers.find((entry) => entry.id === item.id);
        return number ? number.number : null;
      }
      const tariff = tariffs.find((entry) => entry.id === item.id);
      return tariff ? `${tariff.name}${item.qty > 1 ? ` × ${item.qty}` : ''}` : null;
    })
    .filter((item): item is string => Boolean(item));

  const steps = isEsim
    ? [
        {
          icon: BadgeCheck,
          title: 'Подтверждаем данные',
          text: 'Проверим номер и данные для подключения — обычно это занимает несколько минут.',
        },
        {
          icon: Mail,
          title: 'QR-код на почту',
          text: `Отправим QR-код и инструкцию на ${order.customer.email}.`,
        },
        {
          icon: QrCode,
          title: 'Сканируйте и звоните',
          text: 'Настройки телефона → Сотовая связь → Добавить eSIM. Готово.',
        },
      ]
    : [
        {
          icon: BadgeCheck,
          title: 'Подтверждаем бронь',
          text: 'Позвоним или пришлём SMS, чтобы подтвердить дату и салон МегаФона.',
        },
        {
          icon: CalendarClock,
          title: 'Бронь на 3 дня',
          text: `Номер будет ждать вас в салоне в ${order.customer.city}.`,
        },
        {
          icon: Store,
          title: 'Заберите по паспорту',
          text: 'Сотрудник салона выдаст SIM-карту и поможет включить тариф.',
        },
      ];

  return (
    <Section className="pt-10 sm:pt-14">
      <Reveal className="mx-auto max-w-3xl">
        <div className="flex flex-col items-center text-center">
          <motion.span
            initial={reduce ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="relative grid size-20 place-items-center rounded-full bg-brand-100 text-brand-700"
          >
            <span
              aria-hidden
              className="absolute inset-0 -z-10 animate-ping rounded-full bg-brand-200/60 motion-reduce:hidden"
            />
            <Check className="size-10" strokeWidth={2.5} aria-hidden />
          </motion.span>
          <Badge variant="secondary" className="mt-5 px-3 py-1">
            Заказ оформлен
          </Badge>
          <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Спасибо! Номер забронирован
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            Детали заказа отправили на {order.customer.email}. Если что-то изменится — позвоните
            нам, поможем.
          </p>
          <p className="mt-4 rounded-pill border border-line bg-surface px-4 py-2 text-sm font-bold text-ink shadow-soft">
            Номер заказа: <span className="text-brand-700">{order.id}</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span>{formatDateTime(order.createdAt)}</span>
            <span aria-hidden>·</span>
            <span>
              {itemCount} {pluralizeRu(itemCount, ['товар', 'товара', 'товаров'])}
            </span>
            <span aria-hidden>·</span>
            <span>{formatPrice(order.total)}</span>
            <span aria-hidden>·</span>
            <span>{DELIVERY_LABELS[order.customer.delivery]}</span>
          </div>
        </div>

        <Card className="mt-8 p-5 sm:p-6">
          <h2 className="text-base font-bold text-ink">Что дальше</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex flex-col gap-2 rounded-xl border border-line bg-canvas/50 p-4"
                >
                  <span className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="text-xs font-bold text-brand-300">{index + 1}</span>
                  </span>
                  <p className="text-sm font-bold text-ink">{step.title}</p>
                  <p className="text-xs leading-relaxed text-ink-muted">{step.text}</p>
                </li>
              );
            })}
          </ol>

          <div className="mt-5 grid gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                Получатель
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink">{order.customer.name}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                Телефон
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">{order.customer.phone}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                Город
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-ink">
                <MapPin className="size-3.5 text-brand-600" aria-hidden />
                {order.customer.city}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                Способ получения
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink">
                {DELIVERY_LABELS[order.customer.delivery]}
              </p>
            </div>
          </div>

          {composedItems.length > 0 ? (
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Состав заказа
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {composedItems.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink-soft"
                  >
                    <ShoppingBag className="size-3.5 text-brand-600" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <div className="mt-6 flex flex-col items-stretch gap-2 sm:flex-row sm:justify-center">
          <Link to="/" className={cn(buttonVariants({ size: 'lg' }))}>
            <Home className="size-4" aria-hidden />
            На главную
          </Link>
          <Link
            to="/numbers"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Продолжить покупки
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          {!hasTariff ? (
            <Link
              to="/tariffs"
              className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}
            >
              Подобрать тариф
            </Link>
          ) : null}
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
          Демонстрационный заказ: оплата не подключена, данные хранятся только в вашем браузере.
          Условия подключения подтвердит оператор связи МегаФон.
        </p>
      </Reveal>
    </Section>
  );
}
