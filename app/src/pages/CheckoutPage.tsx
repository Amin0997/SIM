import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  AlertTriangle,
  Check,
  Info,
  Mail,
  MessageCircle,
  Nfc,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import type { Order } from '@/types';
import { toast } from 'sonner';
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
import { Skeleton } from '@/components/ui/skeleton';
import { PageHero, Section } from '@/components/site/Section';
import { EmptyState } from '@/components/site/EmptyState';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useCreateOrderMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useActiveNumbers, useActiveTariffs } from '@/api/hooks';
import { useCart } from '@/features/cart/useCart';
import { selectCartItems, clear as clearCart } from '@/features/cart/cartSlice';
import { CHECKOUT_CITIES, DELIVERY_OPTIONS } from '@/features/storefront/constants';
import { PreferredContactPicker } from '@/features/storefront/PreferredContactPicker';
import { OrderSuccess } from '@/features/storefront/OrderSuccess';
import {
  CONTACT_HOURS,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  WHATSAPP_URL,
} from '@/lib/constants';
import { cn, formatPrice, pluralizeRu } from '@/lib/utils';

const checkoutSchema = z.object({
  name: z.string().min(2, 'Укажите имя — минимум 2 символа'),
  phone: z.string().refine((value) => {
    const digits = value.replace(/\D/g, '');
    return digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'));
  }, 'Введите телефон полностью: +7 (999) 123-45-67'),
  email: z
    .string()
    .min(1, 'Укажите e-mail')
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Проверьте e-mail: например, name@example.com'),
  delivery: z.enum(['eSIM', 'салон']),
  city: z.string().min(1, 'Выберите город'),
  /** Канал связи с менеджером: уходит на сервер как customer.preferredContact. */
  preferredContact: z.enum(['whatsapp', 'telegram', 'max', 'call']),
  agree: z.boolean().refine((value) => value, 'Подтвердите согласие с офертой'),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

/** Маска телефона: «+7 (999) 123-45-67», прогрессивно. */
function formatPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('8')) digits = `7${digits.slice(1)}`;
  if (digits.startsWith('7')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (digits.length === 0) return '';
  let result = '+7';
  if (digits.length > 0) result += ` (${digits.slice(0, 3)}`;
  if (digits.length >= 3) result += ')';
  if (digits.length > 3) result += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) result += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) result += `-${digits.slice(8, 10)}`;
  return result;
}

/** Ошибка поля — `field-error` старого сайта: 14px, 650, красная. */
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold leading-snug text-bad">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

/** Заголовок карточки формы: иконка в мятной плашке + подпись. */
function FormSectionHead({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof User;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-[15px] border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
        <Icon className="size-[22px]" aria-hidden />
      </span>
      <div>
        <h2 className="text-[21px] leading-tight text-ink">{title}</h2>
        <p className="text-[13.5px] font-semibold text-ink-muted">{hint}</p>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  // Корзина резолвится в товары каталога: подписываемся на активные позиции
  // (хуки сами досылают запрос, если кэш RTK Query пуст — например, после F5).
  const numbersQuery = useActiveNumbers();
  const tariffsQuery = useActiveTariffs();
  const cart = useCart();
  const cartItems = useAppSelector(selectCartItems);
  const { lines, total, count: itemCount } = cart;
  const [createOrder, createOrderState] = useCreateOrderMutation();
  const [order, setOrder] = useState<Order | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const catalogLoading = numbersQuery.isLoading || tariffsQuery.isLoading;

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      delivery: 'eSIM',
      city: '',
      preferredContact: 'call',
      agree: false,
    },
  });

  const delivery = watch('delivery');

  /**
   * Заказ создаёт сервер (POST /api/orders): он сам проверяет товары, считает
   * цены и итог и возвращает готовый заказ с номером вида MT-1234. Из браузера
   * уходят только позиции и контакты.
   */
  const onSubmit = async (values: CheckoutValues) => {
    if (lines.length === 0 || createOrderState.isLoading) return;
    setSubmitError(null);
    try {
      const created = await createOrder({
        customer: {
          name: values.name.trim(),
          phone: values.phone,
          email: values.email.trim(),
          delivery: values.delivery,
          city: values.city,
          preferredContact: values.preferredContact,
        },
        items: cartItems.map((item) => ({ kind: item.kind, id: item.id, qty: item.qty })),
      }).unwrap();
      dispatch(clearCart());
      setOrder(created);
      toast.success('Заказ оформлен', { description: `Номер заказа: ${created.id}` });
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    } catch (error) {
      const message = queryErrorMessage(error as never, 'Не удалось оформить заказ');
      setSubmitError(message);
      toast.error('Заказ не оформлен', { description: message });
    }
  };

  if (order) {
    return <OrderSuccess order={order} />;
  }

  // Корзина не пуста, но каталог ещё грузится: не показываем «пусто» раньше времени.
  if (cartItems.length > 0 && lines.length === 0 && catalogLoading) {
    return (
      <div>
        <PageHero
          eyebrow="Оформление"
          title="Оформление заказа"
          description="Проверяем выбранные номера и тарифы на сервере."
        />
        <Section>
          <div className="mx-auto grid max-w-3xl gap-4" aria-busy="true" aria-label="Загрузка корзины">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </Section>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div>
        <PageHero
          eyebrow="Оформление"
          title="Оформление заказа"
          description="Осталось подтвердить контакты и способ получения. Но сначала выберите номер — это шаг 1."
        />
        <Section>
          <EmptyState
            className="mx-auto max-w-3xl"
            icon={ShoppingBag}
            title="В корзине пока пусто"
            description="Сначала выберите номер МегаФона — это шаг 1. Тариф можно добавить сразу или позже."
            action={
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link to="/numbers" className={cn(buttonVariants({ size: 'lg' }))}>
                  Выбрать номер
                  <ArrowRight className="size-[18px]" aria-hidden />
                </Link>
                <Link to="/tariffs" className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}>
                  Подобрать тариф
                </Link>
              </div>
            }
          />
        </Section>
      </div>
    );
  }

  return (
    <div>
      <PageHero
        eyebrow="Оформление · шаг 3"
        title="Оформление заказа"
        description="Осталось подтвердить контакты и способ получения. Оплата — после подтверждения заказа менеджером."
        badges={['Данные только для подключения', 'Без предоплаты', 'Возврат 14 дней']}
      />

      <Section className="pt-8 pb-[clamp(40px,5vw,72px)] sm:pt-10">
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start"
        >
          <div className="flex flex-col gap-4">
            <Card className="grid gap-4 p-5 sm:p-6">
              <FormSectionHead
                icon={User}
                title="Контакты"
                hint="Нужны для подтверждения заказа"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="checkout-name" className="mb-1.5 block">
                    Имя
                  </Label>
                  <Input
                    id="checkout-name"
                    placeholder="Иван"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    {...register('name')}
                  />
                  <FieldError message={errors.name?.message} />
                </div>

                <div>
                  <Label htmlFor="checkout-phone" className="mb-1.5 block">
                    Телефон
                  </Label>
                  <Controller
                    control={control}
                    name="phone"
                    render={({ field }) => (
                      <Input
                        id="checkout-phone"
                        value={field.value}
                        onChange={(event) => field.onChange(formatPhoneInput(event.target.value))}
                        onBlur={field.onBlur}
                        ref={field.ref}
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="+7 (999) 123-45-67"
                        aria-invalid={Boolean(errors.phone)}
                      />
                    )}
                  />
                  <FieldError message={errors.phone?.message} />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="checkout-email" className="mb-1.5 block">
                    E-mail
                  </Label>
                  <Input
                    id="checkout-email"
                    type="email"
                    placeholder="name@example.com"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                  <FieldError message={errors.email?.message} />
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-muted">
                    <Mail className="size-4" aria-hidden />
                    Пришлём QR-код eSIM или детали брони
                  </p>
                </div>
              </div>
            </Card>

            {/* Предпочитаемый способ связи — уходит в заказ как customer.preferredContact. */}
            <Card className="grid gap-4 p-5 sm:p-6">
              <FormSectionHead
                icon={MessageCircle}
                title="Предпочитаемый способ связи"
                hint="Как удобнее связаться по заказу"
              />
              <Controller
                control={control}
                name="preferredContact"
                render={({ field }) => (
                  <PreferredContactPicker
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <p className="flex items-start gap-2 text-[13.5px] font-semibold leading-snug text-ink-muted">
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-accent-dark" aria-hidden />
                <span>
                  Менеджер напишет в выбранный мессенджер или позвонит, чтобы подтвердить заказ.
                  Номер и e-mail всё равно понадобятся для оформления. Можно также сразу{' '}
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-ink-soft underline decoration-accent-tint-border underline-offset-4 transition-colors hover:text-accent-dark"
                  >
                    написать нам в WhatsApp
                  </a>
                  .
                </span>
              </p>
            </Card>

            <Card className="grid gap-4 p-5 sm:p-6">
              <FormSectionHead
                icon={delivery === 'eSIM' ? Nfc : Store}
                title="Способ получения"
                hint="eSIM или SIM-карта в салоне МегаФона"
              />

              <div
                className="grid gap-2.5 sm:grid-cols-2"
                role="radiogroup"
                aria-label="Способ получения"
              >
                {DELIVERY_OPTIONS.map((option) => {
                  const Icon = option.value === 'eSIM' ? Nfc : Store;
                  const active = delivery === option.value;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        'flex min-h-[112px] cursor-pointer flex-col gap-2 rounded-md border-2 bg-surface px-4 py-3.5 transition-[border-color,background-color,box-shadow] duration-200 ease-out',
                        'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-secondary',
                        active
                          ? 'border-accent bg-[#F2FBF5] shadow-[0_0_0_3px_rgba(0,185,86,0.1)]'
                          : 'border-line-strong hover:border-accent',
                      )}
                    >
                      <input
                        type="radio"
                        value={option.value}
                        {...register('delivery')}
                        className="sr-only"
                      />
                      <span className="flex items-start gap-2.5">
                        <span
                          className={cn(
                            'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2',
                            active ? 'border-accent bg-accent text-white' : 'border-line-strong',
                          )}
                        >
                          {active ? <Check className="size-3" strokeWidth={4} aria-hidden /> : null}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[15.5px] font-bold text-ink">
                            <Icon className="size-4 text-accent-dark" aria-hidden />
                            {option.title}
                          </span>
                          <span className="mt-0.5 block text-[13.5px] font-semibold leading-snug text-ink-muted">
                            {option.subtitle}
                          </span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="checkout-city" className="mb-1.5 block">
                    Город
                  </Label>
                  <Controller
                    control={control}
                    name="city"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger
                          id="checkout-city"
                          aria-invalid={Boolean(errors.city)}
                          onBlur={field.onBlur}
                        >
                          <SelectValue placeholder="Выберите город" />
                        </SelectTrigger>
                        <SelectContent>
                          {CHECKOUT_CITIES.map((city) => (
                            <SelectItem key={city} value={city}>
                              {city}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError message={errors.city?.message} />
                </div>

                <div className="flex items-start gap-2.5 rounded-md border-[1.5px] border-line bg-canvas-alt px-4 py-3 text-[13.5px] font-semibold leading-relaxed text-ink-soft">
                  <Info className="mt-0.5 size-4 shrink-0 text-accent-dark" aria-hidden />
                  {delivery === 'eSIM'
                    ? 'Ничего получать не нужно: QR-код и инструкция придут на e-mail за 5 минут после подтверждения.'
                    : 'Забронируем номер в салоне МегаФона в выбранном городе. Бронь держим 3 дня, выдаём по паспорту.'}
                </div>
              </div>
            </Card>

            <Card className="grid gap-4 p-5 sm:p-6">
              <FormSectionHead
                icon={ShieldCheck}
                title="Подтверждение"
                hint="Обязательное согласие с условиями"
              />
              <label
                className={cn(
                  'grid grid-cols-[22px_1fr] items-start gap-3 rounded-md border-2 bg-surface px-3.5 py-3 text-[14.5px] font-semibold leading-relaxed text-ink-soft transition-[border-color,background-color] duration-200 ease-out',
                  errors.agree ? 'border-bad bg-[#FDF2F1]' : 'border-line-strong',
                )}
              >
                <input
                  type="checkbox"
                  aria-invalid={Boolean(errors.agree)}
                  {...register('agree')}
                  className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-[5px] accent-accent"
                />
                <span>
                  Согласен с{' '}
                  <Link to="/faq" className="prose-link">
                    условиями оферты
                  </Link>{' '}
                  и обработкой персональных данных для подключения номера.
                </span>
              </label>
              <FieldError message={errors.agree?.message} />
            </Card>
          </div>

          <aside className="lg:sticky lg:top-[92px]">
            <Card className="overflow-hidden rounded-xl">
              <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-line bg-canvas-alt px-5 py-4">
                <div>
                  <h2 className="text-[21px] leading-tight text-ink">Ваш заказ</h2>
                  <p className="text-[13.5px] font-semibold text-ink-muted">
                    {itemCount} {pluralizeRu(itemCount, ['товар', 'товара', 'товаров'])}
                  </p>
                </div>
                <span className="grid size-10 place-items-center rounded-[13px] border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
                  <ShoppingBag className="size-5" aria-hidden />
                </span>
              </div>

              {/* Сводка — `cart-item` старого сайта. */}
              <ul className="flex flex-col gap-2.5 px-4 py-4">
                {lines.map((line) => (
                  <li
                    key={line.key}
                    className={cn(
                      'grid grid-cols-[44px_1fr_auto] items-start gap-3 rounded-md border-[1.5px] border-line bg-surface p-3',
                      line.kind === 'number' && 'border-accent-tint-border bg-[linear-gradient(150deg,#FFFFFF_40%,#F1FCF5)]',
                    )}
                  >
                    <span className="grid size-11 place-items-center rounded-[14px] border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
                      {line.kind === 'number' ? (
                        <Phone className="size-5" aria-hidden />
                      ) : (
                        <Nfc className="size-5" aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[16px] font-bold leading-snug text-ink">
                        {line.title}
                        {line.kind === 'tariff' && line.qty > 1 ? (
                          <span className="text-ink-muted"> × {line.qty}</span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink-muted">
                        {line.subtitle}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-right text-[16px] font-extrabold text-ink tabular-nums">
                      {formatPrice(line.total)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="grid gap-2 border-t-[1.5px] border-dashed border-line-strong px-5 py-4">
                <div className="flex items-center justify-between text-[15px] font-semibold text-ink-soft">
                  <span>Сумма</span>
                  <span className="text-ink tabular-nums">{formatPrice(total)}</span>
                </div>
                <div className="flex items-center justify-between text-[15px] font-semibold text-ink-soft">
                  <span>Доставка</span>
                  <span className="font-bold text-good">Бесплатно</span>
                </div>
                <div className="flex items-baseline justify-between border-t-[1.5px] border-dashed border-line-strong pt-2">
                  <span className="text-[19px] font-bold text-ink">Итого</span>
                  <span className="text-[24px] font-extrabold leading-none tracking-tight text-ink tabular-nums">
                    {formatPrice(total)}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                  Абонентская плата тарифа — за первый месяц, далее ежемесячно. Стоимость номера
                  оплачивается один раз.
                </p>

                <Button
                  type="submit"
                  size="lg"
                  className="mt-1.5 w-full"
                  disabled={createOrderState.isLoading}
                >
                  {createOrderState.isLoading ? 'Оформляем…' : 'Оформить заказ'}
                  <ArrowRight className="size-[18px]" aria-hidden />
                </Button>
                {submitError ? (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md bg-bad-tint px-3.5 py-2.5 text-[14px] font-bold leading-snug text-bad"
                  >
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {submitError}
                  </p>
                ) : null}
                <Button type="button" variant="ghost" className="w-full" onClick={cart.openCart}>
                  Вернуться в корзину
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-[13px] font-semibold text-ink-muted">
                  <ShieldCheck className="size-4" aria-hidden />
                  Оплата после подтверждения заказа
                </p>
              </div>
            </Card>

            <div className="mt-3 flex items-start gap-2.5 rounded-md border-[1.5px] border-line bg-surface px-4 py-3 text-[13.5px] font-semibold leading-relaxed text-ink-muted">
              <Phone className="mt-0.5 size-4 shrink-0 text-accent-dark" aria-hidden />
              <span>
                Поможем с оформлением:{' '}
                <a
                  href={`tel:${CONTACT_PHONE_TEL}`}
                  className="font-bold text-ink-soft underline decoration-accent-tint-border underline-offset-4 transition-colors hover:text-accent-dark"
                >
                  {CONTACT_PHONE_DISPLAY}
                </a>{' '}
                или{' '}
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-ink-soft underline decoration-accent-tint-border underline-offset-4 transition-colors hover:text-accent-dark"
                >
                  WhatsApp
                </a>
                , {CONTACT_HOURS}.
              </span>
            </div>
          </aside>
        </form>
      </Section>
    </div>
  );
}
