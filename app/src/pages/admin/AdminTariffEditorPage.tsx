import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Layers,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  addTariff,
  selectTariffById,
  updateTariff,
} from '@/features/tariffs/tariffsSlice';
import {
  AdminEmptyState,
  AdminPageHeader,
  FormFieldError,
  TariffPreviewCard,
} from '@/features/admin/components';
import { FORMAT_OPTIONS } from '@/features/admin/constants';
import {
  EMPTY_TARIFF_FORM,
  createEmptyPackage,
  tariffFormSchema,
  tariffFormToPayload,
  tariffToFormValues,
  type TariffFormValues,
} from '@/features/admin/schemas';
import { FORMAT_LABELS } from '@/lib/utils';

const FORM_ID = 'tariff-editor-form';

/** Редактор тарифа: создание (/admin/tariffs/new) и правка (/admin/tariffs/:id). */
export default function AdminTariffEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <TariffEditor key={id ?? 'new'} id={id} />;
}

function TariffEditor({ id }: { id?: string }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const existing = useAppSelector((state) => (id ? selectTariffById(state, id) : undefined));

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<TariffFormValues>({
    resolver: zodResolver(tariffFormSchema),
    defaultValues: existing ? tariffToFormValues(existing) : EMPTY_TARIFF_FORM,
    mode: 'onBlur',
  });

  const { fields, append, remove } = useFieldArray<TariffFormValues, 'packages', 'fieldKey'>({
    control,
    name: 'packages',
    keyName: 'fieldKey',
  });

  const values = watch();

  useEffect(() => {
    if (existing) reset(tariffToFormValues(existing));
  }, [existing, reset]);

  if (id && !existing) {
    return (
      <div>
        <AdminPageHeader title="Тариф не найден" backTo="/admin/tariffs" backLabel="К тарифам" />
        <AdminEmptyState
          icon={Zap}
          title="Такого тарифа нет"
          description="Возможно, он был удалён. Вернитесь к списку тарифов."
        >
          <Link to="/admin/tariffs" className={buttonVariants({ size: 'sm' })}>
            <ArrowLeft className="size-4" aria-hidden />
            К списку тарифов
          </Link>
        </AdminEmptyState>
      </div>
    );
  }

  function onSubmit(formValues: TariffFormValues) {
    const payload = tariffFormToPayload(formValues, existing);
    if (existing) {
      dispatch(updateTariff({ id: existing.id, changes: payload }));
      toast.success(`Тариф «${payload.name}» обновлён`);
    } else {
      dispatch(addTariff(payload));
      toast.success(`Тариф «${payload.name}» добавлен — он уже на витрине`);
    }
    navigate('/admin/tariffs');
  }

  return (
    <div>
      <AdminPageHeader
        title={existing ? 'Редактирование тарифа' : 'Новый тариф'}
        description={
          existing
            ? 'Пакеты, форматы и цена сохранятся в localStorage и сразу обновятся на витрине.'
            : 'Соберите тариф из пакетов — он появится в каталоге витрины сразу после сохранения.'
        }
        backTo="/admin/tariffs"
        backLabel="К тарифам"
      >
        <Link to="/admin/tariffs" className={buttonVariants({ variant: 'outline' })}>
          Отмена
        </Link>
        <Button type="submit" form={FORM_ID}>
          <Save className="size-4" aria-hidden />
          {existing ? 'Сохранить' : 'Добавить тариф'}
        </Button>
      </AdminPageHeader>

      <form
        id={FORM_ID}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Zap className="size-5 text-brand-600" aria-hidden />
                Основное
              </CardTitle>
              <CardDescription>Название, цена и описание тарифа.</CardDescription>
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
                <Label>Форматы получения</Label>
                <div className="flex flex-wrap gap-2">
                  {FORMAT_OPTIONS.map((format) => (
                    <label
                      key={format}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-brand-300 has-[:checked]:border-brand-400 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800"
                    >
                      <input
                        type="checkbox"
                        value={format}
                        className="size-4 accent-brand-500"
                        {...register('formats')}
                      />
                      {FORMAT_LABELS[format]}
                    </label>
                  ))}
                </div>
                <FormFieldError message={errors.formats?.message} />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-2.5">
                  <div>
                    <Label htmlFor="popular" className="cursor-pointer">
                      Популярный
                    </Label>
                    <p className="text-xs text-ink-muted">Пометка «Хит» на витрине</p>
                  </div>
                  <Controller
                    control={control}
                    name="popular"
                    render={({ field }) => (
                      <Switch
                        id="popular"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Популярный тариф"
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
                  Интернет и минуты — число или «Безлимит». Доплата добавляется к цене тарифа.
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
                  <div
                    key={field.fieldKey}
                    className="rounded-card border border-line bg-canvas/40 p-3.5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">Пакет {index + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                        disabled={fields.length <= 1}
                        title={
                          fields.length <= 1 ? 'Должен остаться хотя бы один пакет' : undefined
                        }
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

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
                          <Label
                            htmlFor={`packages-${index}-social`}
                            className="cursor-pointer text-xs"
                          >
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
            <Button type="submit" size="lg">
              <Save className="size-5" aria-hidden />
              {existing ? 'Сохранить' : 'Добавить тариф'}
            </Button>
          </div>
        </div>

        <div className="space-y-3 xl:sticky xl:top-6">
          <TariffPreviewCard values={values} />
          <div className="flex items-start gap-2 rounded-xl border border-line bg-surface px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
            Слева — как карточка будет выглядеть на витрине. Сохранение сразу обновит каталог.
          </div>
        </div>

        <div className="hidden justify-end gap-2 xl:col-span-2 xl:flex">
          <Link to="/admin/tariffs" className={buttonVariants({ variant: 'outline' })}>
            Отмена
          </Link>
          <Button type="submit">
            <Save className="size-4" aria-hidden />
            {existing ? 'Сохранить' : 'Добавить тариф'}
          </Button>
        </div>
      </form>
    </div>
  );
}
