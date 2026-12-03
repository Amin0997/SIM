import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Plus, Save, Store, Trash2 } from 'lucide-react';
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
  useCreateStorefrontCardMutation,
  useDeleteStorefrontCardMutation,
  useUpdateStorefrontCardMutation,
} from '@/api/apiSlice';
import { queryErrorMessage, queryFieldError } from '@/api/errors';
import { useStorefrontCards } from '@/api/hooks';
import {
  AdminPageHeader,
  ConfirmDialog,
  FormFieldError,
} from '@/features/admin/components';
import {
  storefrontCardFormToPayload,
  storefrontCardFormSchema,
  storefrontCardToFormValues,
  type StorefrontCardFormValues,
} from '@/features/admin/schemas';
import { HeroNumberCard } from '@/features/storefront/HeroNumberCard';
import { digitsFromPhone, formatDateTime, formatPhoneDigits } from '@/lib/utils';
import type { StorefrontCard } from '@/types';

const FORM_ID = 'admin-storefront-form';

/**
 * «Витрина» в админке: коллекция карточек для карусели на главной.
 * Слева — список карточек, ниже форма выбранной (номер, тариф, пакеты),
 * справа — живой предпросмотр и стопка из трёх карточек.
 */
export default function AdminStorefrontPage() {
  const cards = useStorefrontCards();
  const [createCard, createState] = useCreateStorefrontCardMutation();
  const [deleteCard, deleteState] = useDeleteStorefrontCardMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StorefrontCard | null>(null);

  useEffect(() => {
    if (cards.items.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !cards.items.some((card) => card.id === selectedId)) {
      setSelectedId(cards.items[0]?.id ?? null);
    }
  }, [cards.items, selectedId]);

  const selected = cards.items.find((card) => card.id === selectedId) ?? null;

  async function handleAdd() {
    const nextOrder = cards.items.reduce((max, card) => Math.max(max, card.sortOrder), -1) + 1;
    try {
      const created = await createCard({
        sortOrder: nextOrder,
        number: '+7 900 000-00-00',
        tariffName: 'Новый тариф',
        tariffPrice: 599,
        internetGb: 30,
        internetUnlimited: false,
        minutes: 600,
        minutesUnlimited: false,
        sms: 300,
        smsUnlimited: false,
        socialUnlimited: true,
        active: true,
      }).unwrap();
      setSelectedId(created.id);
      toast.success('Карточка добавлена — заполните её и сохраните');
    } catch (error) {
      toast.error(queryErrorMessage(error as never, 'Не удалось добавить карточку'));
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteCard(pendingDelete.id).unwrap();
      toast.success('Карточка удалена');
    } catch (error) {
      toast.error(queryErrorMessage(error as never, 'Не удалось удалить карточку'));
    } finally {
      setPendingDelete(null);
    }
  }

  if (cards.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Skeleton className="h-[640px] w-full" />
          <Skeleton className="h-[480px] w-full" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title="Витрина"
        description="Карточки на главной странице: номер, тариф и пакеты. На сайте они показываются стопкой из трёх — стрелками листаются."
      >
        <Button variant="outline" onClick={() => void handleAdd()} disabled={createState.isLoading}>
          <Plus className="size-4" aria-hidden />
          {createState.isLoading ? 'Добавляем…' : 'Добавить карточку'}
        </Button>
        <Button type="submit" form={FORM_ID} disabled={!selected}>
          <Save className="size-4" aria-hidden />
          Сохранить
        </Button>
      </AdminPageHeader>

      {cards.isError ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          {cards.errorMessage ?? 'Не удалось загрузить карточки витрины'}
        </p>
      ) : null}

      {cards.items.length > 0 ? (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" aria-label="Карточки витрины">
          {cards.items.map((card, index) => {
            const isActive = card.id === selectedId;
            return (
              <div
                key={card.id}
                className={
                  isActive
                    ? 'flex shrink-0 items-center overflow-hidden rounded-pill border-2 border-ink bg-ink text-mint-ink'
                    : 'flex shrink-0 items-center overflow-hidden rounded-pill border-2 border-line-strong bg-surface text-ink-soft'
                }
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(card.id)}
                  aria-pressed={isActive}
                  className="flex min-h-11 items-center gap-2 py-2 pl-3.5 pr-2 text-sm font-bold"
                >
                  <span className="grid size-6 place-items-center rounded-full bg-white/15 text-[11px] font-extrabold">
                    {index + 1}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">{card.number}</span>
                  {!card.active ? <EyeOff className="size-3.5 opacity-70" aria-hidden /> : null}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(card)}
                  aria-label={`Удалить карточку ${card.number}`}
                  className={
                    isActive
                      ? 'mr-1.5 grid size-8 place-items-center rounded-full text-mint-ink/70 hover:bg-white/15 hover:text-white'
                      : 'mr-1.5 grid size-8 place-items-center rounded-full text-ink-muted hover:bg-red-50 hover:text-red-700'
                  }
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {selected ? (
        <StorefrontEditor key={selected.id} card={selected} />
      ) : (
        <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
          <Store className="mx-auto size-10 text-ink-muted" aria-hidden />
          <p className="mt-3 text-lg font-extrabold text-ink">Карточек пока нет</p>
          <p className="mt-1 text-sm text-ink-muted">
            Добавьте карточку — на главной вместо заглушки появится стопка из трёх.
          </p>
          <Button className="mt-4" onClick={() => void handleAdd()}>
            <Plus className="size-4" aria-hidden />
            Добавить карточку
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Удалить карточку ${pendingDelete?.number ?? ''}?`}
        description="Карточка сразу исчезнет с главной страницы. Действие нельзя отменить."
        confirmLabel="Удалить карточку"
        onConfirm={() => void handleDelete()}
      />
      {deleteState.isLoading ? (
        <span className="sr-only" role="status">
          Удаляем карточку…
        </span>
      ) : null}
    </div>
  );
}

function StorefrontEditor({ card }: { card: StorefrontCard }) {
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
    id: card.id,
    sortOrder: card.sortOrder,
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
    sms: Number.isFinite(values.sms) ? values.sms : 0,
    smsUnlimited: Boolean(values.smsUnlimited),
    socialUnlimited: Boolean(values.socialUnlimited),
    active: Boolean(values.active),
    updatedAt: card.updatedAt,
  };

  async function onSubmit(formValues: StorefrontCardFormValues) {
    setFormError(null);
    try {
      const saved = await updateCard({
        id: card.id,
        input: storefrontCardFormToPayload(formValues, card.sortOrder),
      }).unwrap();
      reset(storefrontCardToFormValues(saved));
      toast.success('Карточка сохранена — она уже на главной странице');
    } catch (error) {
      setFormError(queryErrorMessage(error as never, 'Не удалось сохранить карточку'));
      for (const path of [
        'number',
        'tariffName',
        'tariffPrice',
        'internetGb',
        'minutes',
        'sms',
      ] as const) {
        const message = queryFieldError(error as never, path);
        if (message) setError(path, { type: 'server', message });
      }
    }
  }

  const isSaving = updateState.isLoading;

  return (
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
                Три плитки: интернет, минуты и СМС. У каждой можно включить безлимит;
                соцсети — отдельным тоглом и отдельной иконкой на карточке.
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

                <div className="space-y-2 rounded-xl border border-line bg-canvas/40 p-3.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="storefront-sms">СМС</Label>
                    <Controller
                      control={control}
                      name="smsUnlimited"
                      render={({ field }) => (
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-muted">
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            aria-label="Безлимитные СМС"
                          />
                          Безлимит
                        </label>
                      )}
                    />
                  </div>
                  <Input
                    id="storefront-sms"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    disabled={values.smsUnlimited}
                    aria-invalid={errors.sms ? true : undefined}
                    {...register('sms', {
                      valueAsNumber: true,
                      setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                    })}
                  />
                  <FormFieldError message={errors.sms?.message} />
                </div>
              </div>

              <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/40 px-4 py-2.5">
                <div>
                  <Label htmlFor="storefront-social" className="cursor-pointer">
                    Безлимит на соцсети
                  </Label>
                  <p className="text-xs text-ink-muted">
                    Отдельная иконка «Соцсети безлимит» на карточке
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
                    Показывать в карусели
                  </Label>
                  <p className="text-xs text-ink-muted">
                    {values.active
                      ? 'Карточка участвует в стопке на главной'
                      : 'Карточка скрыта с главной страницы'}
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
              На главной карточки листаются стрелками — стопка из трёх.
            </p>
          </Card>
        </aside>
      </div>
    </form>
  );
}
