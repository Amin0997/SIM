import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Mail,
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
import { Separator } from '@/components/ui/separator';
import { PageHero, Section } from '@/components/site/Section';
import { EmptyState } from '@/components/site/EmptyState';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useCart } from '@/features/cart/useCart';
import { selectCartLines, selectCartTotal, selectCartTotalItems } from '@/features/cart/cartSelectors';
import { selectCartItems } from '@/features/cart/cartSlice';
import { checkout } from '@/features/orders/ordersSlice';
import { CHECKOUT_CITIES, DELIVERY_OPTIONS } from '@/features/storefront/constants';
import { OrderSuccess } from '@/features/storefront/OrderSuccess';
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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const cart = useCart();
  const lines = useAppSelector(selectCartLines);
  const cartItems = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const itemCount = useAppSelector(selectCartTotalItems);
  const [order, setOrder] = useState<Order | null>(null);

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
      agree: false,
    },
  });

  const delivery = watch('delivery');

  const onSubmit = (values: CheckoutValues) => {
    if (lines.length === 0) return;
    const action = dispatch(
      checkout({
        customer: {
          name: values.name.trim(),
          phone: values.phone,
          email: values.email.trim(),
          delivery: values.delivery,
          city: values.city,
        },
        items: cartItems.map((item) => ({ ...item })),
        total,
      }),
    );
    setOrder(action.payload);
    toast.success('Заказ оформлен', {
      description: `Номер заказа: ${action.payload.id}`,
    });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  if (order) {
    return <OrderSuccess order={order} />;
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
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link to="/numbers" className={cn(buttonVariants({ size: 'lg' }))}>
                  Выбрать номер
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  to="/tariffs"
                  className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
                >
                  Подобрать тариф
                </Link>
              </div>
            }
          />
        </Section>
      </div>
    );
  }

  const DeliveryIcon = delivery === 'eSIM' ? Nfc : Store;

  return (
    <div>
      <PageHero
        eyebrow="Оформление · шаг 3"
        title="Оформление заказа"
        description="Осталось подтвердить контакты и способ получения. Оплата — после подтверждения заказа менеджером."
        badges={['Данные только для подключения', 'Без предоплаты', 'Возврат 14 дней']}
      />

      <Section className="pt-8 sm:pt-10">
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-6 lg:grid-cols-[1fr_372px] lg:items-start"
        >
          <div className="flex flex-col gap-4">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <User className="size-4" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">Контакты</h2>
                  <p className="text-xs text-ink-muted">Нужны для подтверждения заказа</p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="checkout-name" className="mb-2 block">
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
                  <Label htmlFor="checkout-phone" className="mb-2 block">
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
                  <Label htmlFor="checkout-email" className="mb-2 block">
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
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted">
                    <Mail className="size-3.5" aria-hidden />
                    На этот адрес придёт QR-код eSIM или детали брони
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <DeliveryIcon className="size-4" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">Способ получения</h2>
                  <p className="text-xs text-ink-muted">eSIM или SIM-карта в салоне МегаФона</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Способ получения">
                {DELIVERY_OPTIONS.map((option) => {
                  const Icon = option.value === 'eSIM' ? Nfc : Store;
                  const active = delivery === option.value;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        'flex min-h-[104px] cursor-pointer flex-col gap-2 rounded-xl border-2 p-4 transition-colors',
                        active
                          ? 'border-brand-500 bg-brand-50/80 shadow-soft'
                          : 'border-line bg-surface hover:border-brand-300 hover:bg-brand-50/40',
                      )}
                    >
                      <input
                        type="radio"
                        value={option.value}
                        {...register('delivery')}
                        className="sr-only"
                      />
                      <span className="flex items-start justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-bold text-ink">
                          <Icon className="size-4 text-brand-600" aria-hidden />
                          {option.title}
                        </span>
                        {active ? (
                          <CheckCircle2 className="size-5 shrink-0 text-brand-600" aria-hidden />
                        ) : null}
                      </span>
                      <span className="text-xs leading-relaxed text-ink-muted">
                        {option.subtitle}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="checkout-city" className="mb-2 block">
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

                <div className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas/60 p-3.5 text-xs leading-relaxed text-ink-muted">
                  <Info className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                  {delivery === 'eSIM'
                    ? 'Ничего получать не нужно: QR-код и инструкция придут на e-mail за 5 минут после подтверждения.'
                    : 'Забронируем номер в салоне МегаФона в выбранном городе. Бронь держим 3 дня, выдаём по паспорту.'}
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <ShieldCheck className="size-4" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">Подтверждение</h2>
                  <p className="text-xs text-ink-muted">Обязательное согласие с условиями</p>
                </div>
              </div>
              <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line bg-canvas/40 p-3.5">
                <input
                  type="checkbox"
                  aria-invalid={Boolean(errors.agree)}
                  {...register('agree')}
                  className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-line-strong accent-brand-500"
                />
                <span className="text-sm leading-relaxed text-ink-soft">
                  Согласен с{' '}
                  <Link
                    to="/faq"
                    className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
                  >
                    условиями оферты
                  </Link>{' '}
                  и обработкой персональных данных для подключения номера.
                </span>
              </label>
              <FieldError message={errors.agree?.message} />
            </Card>
          </div>

          <aside className="lg:sticky lg:top-24">
            <Card className="overflow-hidden p-0">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-ink">Ваш заказ</h2>
                  <p className="text-xs text-ink-muted">
                    {itemCount} {pluralizeRu(itemCount, ['товар', 'товара', 'товаров'])}
                  </p>
                </div>
                <ShoppingBag className="size-5 text-brand-600" aria-hidden />
              </div>

              <ul className="divide-y divide-line px-5">
                {lines.map((line) => (
                  <li key={line.key} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{line.title}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {line.subtitle}
                        {line.kind === 'tariff' && line.qty > 1 ? ` · ${line.qty} ×` : ''}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                      {formatPrice(line.total)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-2 border-t border-line px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">Сумма</span>
                  <span className="font-semibold text-ink tabular-nums">{formatPrice(total)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">Доставка</span>
                  <span className="font-semibold text-brand-700">Бесплатно</span>
                </div>
                <Separator className="my-1" />
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-ink">Итого</span>
                  <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
                    {formatPrice(total)}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  Абонентская плата тарифа — за первый месяц, далее ежемесячно. Стоимость номера
                  оплачивается один раз.
                </p>

                <Button type="submit" size="lg" className="mt-1 w-full">
                  Оформить заказ
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={cart.openCart}
                >
                  Вернуться в корзину
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
                  <ShieldCheck className="size-3.5" aria-hidden />
                  Оплата после подтверждения заказа
                </p>
              </div>
            </Card>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface/70 px-4 py-3 text-xs leading-relaxed text-ink-muted">
              <Phone className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
              Поможем с оформлением: 8 800 550-05-00, ежедневно 8:00–22:00.
            </div>
          </aside>
        </form>
      </Section>
    </div>
  );
}
