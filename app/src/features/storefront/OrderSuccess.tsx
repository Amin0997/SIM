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
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Section } from '@/components/site/Section';
import { Reveal } from '@/components/site/motion';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { cn, formatDateTime, formatPrice, pluralizeRu } from '@/lib/utils';

interface OrderSuccessProps {
  order: Order;
}

/** Экран успешного оформления заказа — «success» старого сайта: мятный круг, номер заказа, шаги. */
export function OrderSuccess({ order }: OrderSuccessProps) {
  const reduce = useReducedMotion();
  const isEsim = order.customer.delivery === 'eSIM';

  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const hasTariff = order.items.some((item) => item.kind === 'tariff');

  // Состав берём из заказа: сервер уже зафиксировал названия и цены на момент оформления.
  const composedItems = order.items.map((item) =>
    item.qty > 1 ? `${item.title} × ${item.qty}` : item.title,
  );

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
        <div className="grid justify-items-center gap-3.5 text-center">
          <motion.span
            initial={reduce ? false : { scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 0.8, 0.3, 1] }}
            className="grid size-[88px] place-items-center rounded-full border-[1.5px] border-accent-tint-border bg-good-tint text-good shadow-[0_18px_36px_-20px_rgba(0,122,61,0.6)]"
          >
            <Check className="size-11" strokeWidth={3} aria-hidden />
          </motion.span>
          <p className="inline-flex items-center gap-2 rounded-pill bg-good-tint px-3.5 py-1.5 text-[14.5px] font-extrabold text-good">
            Заказ оформлен
          </p>
          <h1 className="text-balance text-[clamp(28px,4vw,40px)] leading-[1.08] tracking-[-0.02em] text-ink">
            Спасибо! Номер забронирован
          </h1>
          <p className="max-w-[46ch] text-pretty text-[16.5px] leading-relaxed text-ink-soft">
            Детали заказа отправили на {order.customer.email}. Если что-то изменится — позвоните нам,
            поможем.
          </p>
          <p className="inline-flex flex-wrap items-center justify-center gap-2 rounded-pill bg-accent-tint px-4.5 py-2.5 text-[17px] font-extrabold tracking-[0.02em] text-accent-deeper">
            Номер заказа: <span>{order.id}</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px] font-semibold text-ink-muted">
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

        <Card className="mt-8 rounded-xl p-5 sm:p-6">
          <h2 className="text-[21px] text-ink">Что дальше</h2>
          <ol className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex flex-col gap-2 rounded-md bg-good-tint p-3.5"
                >
                  <span className="flex items-center justify-between">
                    <span className="grid size-8 place-items-center rounded-full bg-good text-white">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="grid size-7 place-items-center rounded-full bg-white text-[13px] font-extrabold text-good">
                      {index + 1}
                    </span>
                  </span>
                  <p className="text-[15.5px] font-bold text-[#006633]">{step.title}</p>
                  <p className="text-[13.5px] font-semibold leading-relaxed text-[#00743A]">
                    {step.text}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 grid gap-3 rounded-md border-[1.5px] border-line bg-canvas-alt p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-accent-deeper">
                Получатель
              </p>
              <p className="mt-0.5 text-[15px] font-bold text-ink">{order.customer.name}</p>
            </div>
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-accent-deeper">
                Телефон
              </p>
              <p className="mt-0.5 text-[15px] font-bold text-ink tabular-nums">
                {order.customer.phone}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-accent-deeper">
                Город
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                <MapPin className="size-4 text-accent-dark" aria-hidden />
                {order.customer.city}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-accent-deeper">
                Способ получения
              </p>
              <p className="mt-0.5 text-[15px] font-bold text-ink">
                {DELIVERY_LABELS[order.customer.delivery]}
              </p>
            </div>
          </div>

          {composedItems.length > 0 ? (
            <div className="mt-4">
              <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
                Состав заказа
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {composedItems.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-pill border-[1.5px] border-line bg-surface px-3 py-1.5 text-[13px] font-bold text-ink-soft"
                  >
                    <ShoppingBag className="size-3.5 text-accent-dark" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          <Link to="/" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
            <Home className="size-[18px]" aria-hidden />
            На главную
          </Link>
          <Link
            to="/numbers"
            className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'w-full')}
          >
            Продолжить покупки
            <ArrowRight className="size-[18px]" aria-hidden />
          </Link>
          {!hasTariff ? (
            <Link
              to="/tariffs"
              className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'w-full')}
            >
              Подобрать тариф
            </Link>
          ) : null}
        </div>

        <p className="mt-6 text-center text-[13.5px] leading-relaxed text-ink-muted">
          Заказ сохранён на сервере под номером {order.id}: оплата не подключена, менеджер свяжется
          для подтверждения. Условия подключения подтвердит оператор связи МегаФон.
        </p>
      </Reveal>
    </Section>
  );
}
