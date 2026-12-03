import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Save, Store } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui';
import {
  useGetStorefrontCardQuery,
  useUpdateStorefrontCardMutation,
} from '@/api/apiSlice';
import { queryErrorMessage, queryFieldError } from '@/api/errors';
import { AdminPageHeader, FormFieldError } from '@/features/admin/components';
import {
  storefrontCardFormToPayload,
  storefrontCardFormSchema,
  storefrontCardToFormValues,
  type StorefrontCardFormValues,
} from '@/features/admin/schemas';
import { HeroNumberCard } from '@/features/storefront/HeroNumberCard';
import { DEFAULT_STOREFRONT_CARD } from '@/features/storefront/storefront-card';
import { digitsFromPhone, formatDateTime, formatPhoneDigits } from '@/lib/utils';
import type { StorefrontCard } from '@/types';

const FORM_ID = 'admin-storefront-form';

/**
 * «Витрина» в админке: карточка-плашка, которая показывается на главной
 * странице справа. Слева — форма (номер, тариф, пакеты, безлимиты), справа —
 * живой предпросмотр той же карточки, что видит посетитель.
 */
export default function AdminStorefrontPage() {
  const { data, isLoading, isFetching, isError, error } = useGetStorefrontCardQuery();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-[440px] w-full" />
        </div>
      </div>
    );
  }

  return (
    <StorefrontEditor
      card={data ?? DEFAULT_STOREFRONT_CARD}
      loadError={
        isError
          ? queryErrorMessage(error as never, 'Не удалось загрузить карточку витрины')
          : null
      }
      isRefreshing={isFetching}
    />
  );
}

function StorefrontEditor({
  card,
  loadError,
  isRefreshing,
}: {
  card: StorefrontCard;
  loadError: string | null;
  isRefreshing: boolean;
}) {
  const [updateCard, updateState] = useUpdateStorefrontCardMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    watch,
    setError,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<StorefrontCardFormValues>({
    resolver: zodResolver(storefrontCardFormSchema),
    defaultValues: storefrontCardToFormValues(card),
    mode: 'onBlur',
  });

  const values = watch();

  const previewCard: StorefrontCard = {
    number:
      values.number.trim() === ''
        ? '—'
        : formatPhoneDigits(digitsFromPhone(values.number)) || values.number,
    digits: digitsFromPhone(values.number),
    tariffName: values.tariffName ?? '',
    tariffPrice:
      values.tariffPrice.trim() === '' ? null : Math.max(0, Number(values.tariffPrice) || 0),
    internetGb: Number.isFinite(values.internetGb) ? values.internetGb : 0,
    internetUnlimited: Boolean(values.internetUnlimited),
    minutes: Number.isFinite(values.minutes) ? values.minutes : 0,
    minutesUnlimited: Boolean(values.minutesUnlimited),
    socialUnlimited: Boolean(values.socialUnlimited),
    active: Boolean(values.active),
    updatedAt: card.updatedAt,
  };

  async function onSubmit(formValues: StorefrontCardFormValues) {
    setFormError(null);
    try {
      const saved = await updateCard(storefrontCardFormToPayload(formValues)).unwrap();
      reset(storefrontCardToFormValues(saved));
      toast.success('Карточка витрины сохранена — она уже на главной странице');
    } catch (error) {
      setFormError(queryErrorMessage(error as never, 'Не удалось сохранить карточку'));
      for (const path of [
        'number',
        'tariffName',
        'tariffPrice',
        'internetGb',
        'minutes',
      ] as const) {
        const message = queryFieldError(error as never, path);
        if (message) setError(path, { type: 'server', message });
      }
    }
  }

  const isSaving = updateState.isLoading;

  return (
    <div>
      <AdminPageHeader
        title="Витрина"
        description="Карточка справа на главной странице сайта: номер, тариф и пакеты. Сохраните — и посетители увидят её сразу."
      >
        <Button type="submit" form={FORM_ID} disabled={isSaving}>
          <Save className="size-4" aria-hidden />
          {isSaving ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </AdminPageHeader>

      {loadError ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          {loadError}. Показана заглушка — сохранить карточку можно и сейчас,
          если сервер доступен.
        </p>
      ) : null}

      <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            {formError ? (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {formError}
              </p>
            ) : null}

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Store className="size-5 text-brand-600" aria-hidden />
                  Номер и тариф
                </CardTitle>
                <CardDescription>
                  То, что посетитель видит крупным текстом на карточке. Номер здесь —
                  рекламный: заказ по нему не оформляется.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="storefront-number">Номер</Label>
                  <Input
                    id="storefront-number"
                    placeholder="+7 (999) 777-77-77"
                    inputMode="tel"
                    aria-invalid={errors.number ? true : undefined}
                    {...register('number')}
                  />
                  <FormFieldError message={errors.number?.message} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
                  <div className="space-y-2">
                    <Label htmlFor="storefront-tariff-name">Название тарифа</Label>
                    <Input
                      id="storefront-tariff-name"
                      placeholder="МегаФон Оптимум"
                      aria-invalid={errors.tariffName ? true : undefined}
                      {...register('tariffName')}
                    />
                    <FormFieldError message={errors.tariffName?.message} />
                    <p className="text-xs text-ink-muted">
                      Оставьте пустым, чтобы не показывать строку тарифа.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="storefront-tariff-price">Цена, ₽/мес</Label>
                    <Input
                      id="storefront-tariff-price"
                      inputMode="numeric"
                      placeholder="Не задана"
                      aria-invalid={errors.tariffPrice ? true : undefined}
                      {...register('tariffPrice')}
                    />
                    <FormFieldError message={errors.tariffPrice?.message} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle>Пакеты и безлимиты</CardTitle>
                <CardDescription>
                  Три плитки на карточке: интернет, минуты и соцсети. У каждой можно
                  включить безлимит — соцсети переключаются отдельным тоглом.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-line bg-canvas/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="storefront-internet">Интернет, ГБ</Label>
                      <Controller
                        control={control}
                        name="internetUnlimited"
                        render={({ field }) => (
                          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-muted">
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              aria-label="Безлимитный интернет"
                            />
                            Безлимит
                          </label>
                        )}
                      />
                    </div>
                    <Input
                      id="storefront-internet"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      disabled={values.internetUnlimited}
                      aria-invalid={errors.internetGb ? true : undefined}
                      {...register('internetGb', {
                        valueAsNumber: true,
                        setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                      })}
                    />
                    <FormFieldError message={errors.internetGb?.message} />
                  </div>

                  <div className="space-y-2 rounded-xl border border-line bg-canvas/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="storefront-minutes">Минуты</Label>
                      <Controller
                        control={control}
                        name="minutesUnlimited"
                        render={({ field }) => (
                          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-muted">
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              aria-label="Безлимитные минуты"
                            />
                            Безлимит
                          </label>
                        )}
                      />
                    </div>
                    <Input
                      id="storefront-minutes"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      disabled={values.minutesUnlimited}
                      aria-invalid={errors.minutes ? true : undefined}
                      {...register('minutes', {
                        valueAsNumber: true,
                        setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                      })}
                    />
                    <FormFieldError message={errors.minutes?.message} />
                  </div>
                </div>

                <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/40 px-4 py-2.5">
                  <div>
                    <Label htmlFor="storefront-social" className="cursor-pointer">
                      Безлимит на соцсети
                    </Label>
                    <p className="text-xs text-ink-muted">
                      Отдельный тогл: плитка «∞ соцсети» на карточке
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="socialUnlimited"
                    render={({ field }) => (
                      <Switch
                        id="storefront-social"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Безлимит на соцсети"
                      />
                    )}
                  />
                </div>

                <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/40 px-4 py-2.5">
                  <div>
                    <Label htmlFor="storefront-active" className="cursor-pointer">
                      Показывать на главной
                    </Label>
                    <p className="text-xs text-ink-muted">
                      {values.active
                        ? 'Карточка заменит заглушку на сайте'
                        : 'На главной останется заглушка по умолчанию'}
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="active"
                    render={({ field }) => (
                      <Switch
                        id="storefront-active"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Показывать карточку на главной"
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end xl:hidden">
              <Button type="submit" size="lg" disabled={isSaving}>
                <Save className="size-5" aria-hidden />
                {isSaving ? 'Сохраняем…' : 'Сохранить'}
              </Button>
            </div>
          </div>

          <aside className="space-y-3 xl:sticky xl:top-6">
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                  Предпросмотр на главной
                </p>
                {previewCard.active ? (
                  <Badge variant="default" className="gap-1">
                    <Eye className="size-3" aria-hidden />
                    Показывается
                  </Badge>
                ) : (
                  <Badge variant="muted" className="gap-1">
                    <EyeOff className="size-3" aria-hidden />
                    Скрыта
                  </Badge>
                )}
              </div>
              <div className="rounded-[28px] bg-hero-mint p-4">
                <HeroNumberCard card={previewCard} static />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {isDirty
                  ? 'Есть несохранённые изменения — на сайте пока старые данные.'
                  : 'Карточка совпадает с сохранённой версией.'}
              </p>
            </Card>

            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                Последнее сохранение
              </p>
              <p className="mt-1.5 text-sm font-semibold text-ink">
                {formatDateTime(card.updatedAt)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isRefreshing ? 'Обновляем данные…' : 'Данные с сервера актуальны.'}
              </p>
            </Card>
          </aside>

          <div className="hidden justify-end xl:col-span-2 xl:flex">
            <Button type="submit" disabled={isSaving}>
              <Save className="size-4" aria-hidden />
              {isSaving ? 'Сохраняем…' : 'Сохранить'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
