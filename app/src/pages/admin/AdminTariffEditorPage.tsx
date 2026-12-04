import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, Layers, Plus, Save, Trash2, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui';
import { useCreateTariffMutation, useUpdateTariffMutation } from '@/api/apiSlice';
import { queryErrorMessage, queryFieldError } from '@/api/errors';
import { useAllTariffs } from '@/api/hooks';
import {
  AdminEmptyState,
  AdminPageHeader,
  FormFieldError,
} from '@/features/admin/components';
import {
  createEmptyPackage,
  createEmptyTariffForm,
  tariffFormSchema,
  tariffFormToPatch,
  tariffFormToPayload,
  tariffToFormValues,
  type TariffFormValues,
} from '@/features/admin/schemas';
import { TARIFF_CATEGORIES, TARIFF_CATEGORY_LABELS } from '@/types';
import { cn, formatPrice, pluralizeRu } from '@/lib/utils';

const FORM_ID = 'tariff-editor-form';

/** Редактор тарифа: создание (/admin/tariffs/new) и правка (/admin/tariffs/:id). */
export default function AdminTariffEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <TariffEditor key={id ?? 'new'} id={id} />;
}

function TariffEditor({ id }: { id?: string }) {
  const navigate = useNavigate();
  const tariffs = useAllTariffs();
  const [createTariff, createState] = useCreateTariffMutation();
  const [updateTariff, updateState] = useUpdateTariffMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const initial = id ? tariffs.items.find((item) => item.id === id) : undefined;

  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<TariffFormValues>({
    resolver: zodResolver(tariffFormSchema),
    defaultValues: initial ? tariffToFormValues(initial) : createEmptyTariffForm(),
    mode: 'onBlur',
  });

  const { fields, append, remove } = useFieldArray<TariffFormValues, 'packages', 'fieldKey'>({
    control,
    name: 'packages',
    keyName: 'fieldKey',
  });

  /*
   * Прямой заход/перезагрузка /admin/tariffs/:id: тариф грузится асинхронно,
   * форма успевает инициализироваться пустыми дефолтами. Когда данные пришли,
   * один раз заполняем форму ими (если пользователь ещё не начал редактировать).
   */
  useEffect(() => {
    if (!initial) return;
    if (isDirty) return;
    reset(tariffToFormValues(initial));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id, reset]);

  const values = watch();
  const isSaving = createState.isLoading || updateState.isLoading;

  if (id && tariffs.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (id && !initial) {
    return (
      <div>
        <AdminPageHeader title="Тариф не найден" backTo="/admin/tariffs" backLabel="К тарифам" />
        <AdminEmptyState
          icon={Zap}
          title={tariffs.isError ? 'Не удалось загрузить тариф' : 'Такого тарифа нет'}
          description={
            tariffs.isError
              ? (tariffs.errorMessage ?? 'Сервер недоступен — попробуйте обновить страницу.')
              : 'Возможно, он был удалён. Вернитесь к списку тарифов.'
          }
        >
          {tariffs.isError ? (
            <Button variant="outline" size="sm" onClick={tariffs.refetch}>
              Повторить
            </Button>
          ) : null}
          <Link to="/admin/tariffs" className={buttonVariants({ size: 'sm' })}>
            <ArrowLeft className="size-4" aria-hidden />
            К списку тарифов
          </Link>
        </AdminEmptyState>
      </div>
    );
  }

  async function onSubmit(formValues: TariffFormValues) {
    setFormError(null);
    const payload = tariffFormToPayload(formValues);
    try {
      if (initial) {
        const patch = tariffFormToPatch(formValues, initial);
        if (Object.keys(patch).length === 0) {
          toast.info('Изменений нет');
          navigate('/admin/tariffs');
          return;
        }
        await updateTariff({ id: initial.id, changes: patch }).unwrap();
        toast.success(`Тариф «${payload.name}» обновлён`);
      } else {
        await createTariff(payload).unwrap();
        toast.success(`Тариф «${payload.name}» добавлен — он уже на витрине`);
      }
      navigate('/admin/tariffs');
    } catch (error) {
      setFormError(queryErrorMessage(error as never, 'Не удалось сохранить тариф'));
      for (const path of ['name', 'price', 'oldPrice', 'description', 'categories', 'packages'] as const) {
        const message = queryFieldError(error as never, path);
        if (message) setError(path, { type: 'server', message });
      }
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={initial ? 'Редактирование тарифа' : 'Новый тариф'}
        description={
          initial
            ? 'Пакеты и цена сохранятся на сервере и сразу обновятся на витрине.'
            : 'Соберите тариф из пакетов — он появится в каталоге витрины сразу после сохранения.'
        }
        backTo="/admin/tariffs"
        backLabel="К тарифам"
      >
        <Link to="/admin/tariffs" className={buttonVariants({ variant: 'outline' })}>
          Отмена
        </Link>
        <Button type="submit" form={FORM_ID} disabled={isSaving}>
          <Save className="size-4" aria-hidden />
          {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить тариф'}
        </Button>
      </AdminPageHeader>

      <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {formError}
          </p>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Zap className="size-5 text-brand-600" aria-hidden />
                  Основное
                </CardTitle>
                <CardDescription>
                  Название, цена и описание. Тариф доступен и как eSIM, и в салоне — способ получения
                  покупатель выбирает при оформлении.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Название тарифа</Label>
                  <Input
                    id="name"
                    placeholder="МегаФон Оптимум"
                    aria-invalid={errors.name ? true : undefined}
                    {...register('name')}
                  />
                  <FormFieldError message={errors.name?.message} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="price">Цена, ₽/мес</Label>
                    <Input
                      id="price"
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      aria-invalid={errors.price ? true : undefined}
                      {...register('price', { valueAsNumber: true })}
                    />
                    <FormFieldError message={errors.price?.message} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="oldPrice">Старая цена, ₽</Label>
                    <Input
                      id="oldPrice"
                      type="text"
                      inputMode="numeric"
                      placeholder="Не задана"
                      aria-invalid={errors.oldPrice ? true : undefined}
                      {...register('oldPrice')}
                    />
                    <FormFieldError message={errors.oldPrice?.message} />
                    <p className="text-xs text-ink-muted">
                      Показывается зачёркнутой рядом с ценой. Оставьте пустым, если скидки нет.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Описание</Label>
                  <Textarea
                    id="description"
                    rows={4}
                    placeholder="Кому подойдёт тариф, что входит и как подключить."
                    aria-invalid={errors.description ? true : undefined}
                    {...register('description')}
                  />
                  <FormFieldError message={errors.description?.message} />
                </div>

                <div className="space-y-2">
                  <Label>Категории на витрине</Label>
                  <Controller
                    control={control}
                    name="categories"
                    render={({ field }) => {
                      const selected = field.value ?? [];
                      const toggle = (category: (typeof TARIFF_CATEGORIES)[number]) => {
                        const next = selected.includes(category)
                          ? selected.filter((item) => item !== category)
                          : TARIFF_CATEGORIES.filter(
                              (item) => item === category || selected.includes(item),
                            );
                        field.onChange(next);
                      };
                      return (
                        <div
                          className="flex flex-wrap gap-2"
                          role="group"
                          aria-label="Категории тарифа"
                        >
                          {TARIFF_CATEGORIES.map((category) => {
                            const active = selected.includes(category);
                            return (
                              <button
                                key={category}
                                type="button"
                                onClick={() => toggle(category)}
                                aria-pressed={active}
                                className={cn(
                                  'inline-flex min-h-10 items-center gap-1.5 rounded-pill border-2 px-3.5 text-sm font-bold transition-[border-color,background-color,color] duration-160',
                                  active
                                    ? 'border-ink bg-ink text-mint-ink'
                                    : 'border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-ink',
                                )}
                              >
                                {active ? <Check className="size-4" aria-hidden /> : null}
                                {TARIFF_CATEGORY_LABELS[category]}
                              </button>
                            );
                          })}
                        </div>
                      );
                    }}
                  />
                  <FormFieldError message={errors.categories?.message} />
                  <p className="text-xs text-ink-muted">
                    Можно выбрать несколько категорий — по ним работают фильтры «Звонки», «Интернет»
                    и «Устройства» на странице тарифов.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-2.5">
                    <div>
                      <Label htmlFor="popular" className="cursor-pointer">
                        Хит линейки
                      </Label>
                      <p className="text-xs text-ink-muted">Бейдж «Хит» на витрине</p>
                    </div>
                    <Controller
                      control={control}
                      name="popular"
                      render={({ field }) => (
                        <Switch
                          id="popular"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          aria-label="Хит линейки"
                        />
                      )}
                    />
                  </div>
                  <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-2.5">
                    <div>
                      <Label htmlFor="tariff-active" className="cursor-pointer">
                        Активен
                      </Label>
                      <p className="text-xs text-ink-muted">Виден в каталоге витрины</p>
                    </div>
                    <Controller
                      control={control}
                      name="active"
                      render={({ field }) => (
                        <Switch
                          id="tariff-active"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          aria-label="Тариф активен"
                        />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start justify-between gap-3 pb-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="size-5 text-brand-600" aria-hidden />
                    Пакеты
                  </CardTitle>
                  <CardDescription>
                    Интернет, минуты и СМС — число или «Безлимит». Доплата добавляется к цене тарифа.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => append(createEmptyPackage(`Пакет ${fields.length + 1}`))}
                >
                  <Plus className="size-4" aria-hidden />
                  Пакет
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <FormFieldError message={errors.packages?.message} />
                {fields.map((field, index) => {
                  const packageErrors = errors.packages?.[index];
                  return (
                    <div key={field.fieldKey} className="rounded-card border border-line bg-canvas/40 p-3.5">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-ink">Пакет {index + 1}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                          disabled={fields.length <= 1}
                          title={fields.length <= 1 ? 'Должен остаться хотя бы один пакет' : undefined}
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                          Удалить
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label htmlFor={`packages-${index}-title`}>Название пакета</Label>
                          <Input
                            id={`packages-${index}-title`}
                            placeholder="Основной пакет"
                            aria-invalid={packageErrors?.title ? true : undefined}
                            {...register(`packages.${index}.title`)}
                          />
                          <FormFieldError message={packageErrors?.title?.message} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <Label htmlFor={`packages-${index}-internet`}>Интернет, ГБ</Label>
                              <Controller
                                control={control}
                                name={`packages.${index}.internetUnlimited`}
                                render={({ field: switchField }) => (
                                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                                    <Switch
                                      checked={switchField.value}
                                      onCheckedChange={switchField.onChange}
                                      aria-label={`Безлимитный интернет в пакете ${index + 1}`}
                                    />
                                    Безлимит
                                  </label>
                                )}
                              />
                            </div>
                            <Input
                              id={`packages-${index}-internet`}
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              placeholder="0"
                              disabled={values.packages?.[index]?.internetUnlimited}
                              aria-invalid={packageErrors?.internetGb ? true : undefined}
                              {...register(`packages.${index}.internetGb`, {
                                valueAsNumber: true,
                                setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                              })}
                            />
                            <FormFieldError message={packageErrors?.internetGb?.message} />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <Label htmlFor={`packages-${index}-minutes`}>Минуты</Label>
                              <Controller
                                control={control}
                                name={`packages.${index}.minutesUnlimited`}
                                render={({ field: switchField }) => (
                                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                                    <Switch
                                      checked={switchField.value}
                                      onCheckedChange={switchField.onChange}
                                      aria-label={`Безлимитные минуты в пакете ${index + 1}`}
                                    />
                                    Безлимит
                                  </label>
                                )}
                              />
                            </div>
                            <Input
                              id={`packages-${index}-minutes`}
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              placeholder="0"
                              disabled={values.packages?.[index]?.minutesUnlimited}
                              aria-invalid={packageErrors?.minutes ? true : undefined}
                              {...register(`packages.${index}.minutes`, {
                                valueAsNumber: true,
                                setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                              })}
                            />
                            <FormFieldError message={packageErrors?.minutes?.message} />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <Label htmlFor={`packages-${index}-sms`}>СМС</Label>
                              <Controller
                                control={control}
                                name={`packages.${index}.smsUnlimited`}
                                render={({ field: switchField }) => (
                                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                                    <Switch
                                      checked={switchField.value}
                                      onCheckedChange={switchField.onChange}
                                      aria-label={`Безлимитные СМС в пакете ${index + 1}`}
                                    />
                                    Безлимит
                                  </label>
                                )}
                              />
                            </div>
                            <Input
                              id={`packages-${index}-sms`}
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              placeholder="0"
                              disabled={values.packages?.[index]?.smsUnlimited}
                              aria-invalid={packageErrors?.sms ? true : undefined}
                              {...register(`packages.${index}.sms`, {
                                valueAsNumber: true,
                                setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                              })}
                            />
                            <FormFieldError message={packageErrors?.sms?.message} />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
                            <Label htmlFor={`packages-${index}-social`} className="cursor-pointer text-xs">
                              Соцсети безлимит
                            </Label>
                            <Controller
                              control={control}
                              name={`packages.${index}.socialUnlimited`}
                              render={({ field: switchField }) => (
                                <Switch
                                  id={`packages-${index}-social`}
                                  checked={switchField.value}
                                  onCheckedChange={switchField.onChange}
                                  aria-label={`Безлимит на соцсети в пакете ${index + 1}`}
                                />
                              )}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`packages-${index}-addon`}>Доплата, ₽</Label>
                            <Input
                              id={`packages-${index}-addon`}
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              placeholder="0"
                              aria-invalid={packageErrors?.priceAddon ? true : undefined}
                              {...register(`packages.${index}.priceAddon`, {
                                valueAsNumber: true,
                                setValueAs: (value: unknown) => (value === '' ? 0 : Number(value)),
                              })}
                            />
                            <FormFieldError message={packageErrors?.priceAddon?.message} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => append(createEmptyPackage(`Пакет ${fields.length + 1}`))}
                >
                  <Plus className="size-4" aria-hidden />
                  Добавить пакет
                </Button>
              </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end xl:hidden">
              <Link to="/admin/tariffs" className={buttonVariants({ variant: 'outline' })}>
                Отмена
              </Link>
              <Button type="submit" size="lg" disabled={isSaving}>
                <Save className="size-5" aria-hidden />
                {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить тариф'}
              </Button>
            </div>
          </div>

          <aside className="xl:sticky xl:top-6">
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Итог на витрине</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-ink">
                {formatPrice(Number.isFinite(values.price) ? values.price : 0)}
                <span className="ml-1 text-xs font-semibold text-ink-muted">/ мес</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {fields.length} {pluralizeRu(fields.length, ['пакет', 'пакета', 'пакетов'])} · любой
                способ получения.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="outline">eSIM или салон</Badge>
                {values.categories?.map((category) => (
                  <Badge key={category} variant="secondary">
                    {TARIFF_CATEGORY_LABELS[category]}
                  </Badge>
                ))}
                {values.popular ? <Badge variant="default">Хит</Badge> : null}
                {values.active ? <Badge variant="muted">Активен</Badge> : <Badge variant="danger">Скрыт</Badge>}
              </div>
              {isDirty ? (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                  Есть несохранённые изменения
                </p>
              ) : null}
            </Card>
          </aside>

          <div className="hidden justify-end gap-2 xl:col-span-2 xl:flex">
            <Link to="/admin/tariffs" className={buttonVariants({ variant: 'outline' })}>
              Отмена
            </Link>
            <Button type="submit" disabled={isSaving}>
              <Save className="size-4" aria-hidden />
              {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить тариф'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
