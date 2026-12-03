import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  ArrowLeft,
  Flame,
  Percent,
  Save,
  Smartphone,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui';
import { useCreateNumberMutation, useUpdateNumberMutation } from '@/api/apiSlice';
import { queryErrorMessage, queryFieldError } from '@/api/errors';
import { useAllNumbers, useCategories } from '@/api/hooks';
import type { PhoneNumber } from '@/types';
import {
  AdminEmptyState,
  AdminPageHeader,
  FormFieldError,
} from '@/features/admin/components';
import {
  EMPTY_NUMBER_FORM,
  numberFormSchema,
  numberFormToPatch,
  numberFormToPayload,
  numberToFormValues,
  parseTags,
  type NumberFormValues,
} from '@/features/admin/schemas';
import {
  categoryLabel,
  digitsFromPhone,
  finalNumberPrice,
  formatPhoneDigits,
  formatPrice,
} from '@/lib/utils';

const FORM_ID = 'number-editor-form';

/** Редактор номера: создание (/admin/numbers/new) и правка (/admin/numbers/:id). */
export default function AdminNumberEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <NumberEditor key={id ?? 'new'} id={id} />;
}

function NumberEditor({ id }: { id?: string }) {
  const navigate = useNavigate();
  const numbers = useAllNumbers();
  const categories = useCategories();
  const [createNumber, createState] = useCreateNumberMutation();
  const [updateNumber, updateState] = useUpdateNumberMutation();
  const [formError, setFormError] = useState<string | null>(null);

  // Редактор создаётся с key={id}, поэтому дефолты формы считаем один раз.
  const initial = id ? numbers.items.find((item) => item.id === id) : undefined;

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<NumberFormValues>({
    resolver: zodResolver(numberFormSchema),
    defaultValues: initial ? numberToFormValues(initial) : EMPTY_NUMBER_FORM,
    mode: 'onBlur',
  });

  /*
   * Прямой заход/перезагрузка /admin/numbers/:id: номер грузится асинхронно,
   * форма успевает инициализироваться с пустыми дефолтами. Когда данные пришли,
   * один раз заполняем форму ими (если пользователь ещё не начал редактировать).
   */
  useEffect(() => {
    if (!initial) return;
    if (isDirty) return;
    reset(numberToFormValues(initial));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id, reset]);

  const values = watch();
  const isSaving = createState.isLoading || updateState.isLoading;

  if (id && numbers.isLoading) {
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
        <AdminPageHeader title="Номер не найден" backTo="/admin/numbers" backLabel="К номерам" />
        <AdminEmptyState
          icon={Smartphone}
          title={numbers.isError ? 'Не удалось загрузить номер' : 'Такого номера нет'}
          description={
            numbers.isError
              ? (numbers.errorMessage ?? 'Сервер недоступен — попробуйте обновить страницу.')
              : 'Возможно, он был удалён. Вернитесь к списку и выберите другой номер.'
          }
        >
          {numbers.isError ? (
            <Button variant="outline" size="sm" onClick={numbers.refetch}>
              Повторить
            </Button>
          ) : null}
          <Link to="/admin/numbers" className={buttonVariants({ size: 'sm' })}>
            <ArrowLeft className="size-4" aria-hidden />
            К списку номеров
          </Link>
        </AdminEmptyState>
      </div>
    );
  }

  const digits = digitsFromPhone(values.number);
  const discount = Number.isFinite(values.discountPercent) ? values.discountPercent : 0;
  const hasManual = values.manualPrice.trim() !== '';

  /** Итоговая цена на витрине — видно прямо в форме, без отдельной карточки-превью. */
  const editorPreviewPrice: PhoneNumber = {
    id: initial?.id ?? 'preview',
    number: values.number,
    digits,
    suffix: digits.slice(-4),
    basePrice: Number.isFinite(values.basePrice) ? Math.max(0, Math.round(values.basePrice)) : 0,
    discountPercent: Math.min(90, Math.max(0, Math.round(discount))),
    manualPrice: hasManual ? Math.max(0, Math.round(Number(values.manualPrice)) || 0) : null,
    category: values.category,
    tags: [],
    active: values.active,
    popular: values.popular,
    createdAt: initial?.createdAt ?? new Date().toISOString(),
  };

  function normalizeNumber() {
    const current = digitsFromPhone(values.number);
    if (current.length === 10) {
      setValue('number', formatPhoneDigits(current), { shouldValidate: true, shouldDirty: true });
    }
  }

  function applyServerFieldErrors(error: unknown) {
    const fields: Array<keyof NumberFormValues> = [
      'number',
      'basePrice',
      'discountPercent',
      'manualPrice',
      'category',
      'tags',
      'description',
    ];
    let matched = false;
    for (const field of fields) {
      const message = queryFieldError(error as never, field);
      if (message) {
        setError(field, { type: 'server', message });
        matched = true;
      }
    }
    return matched;
  }

  async function onSubmit(formValues: NumberFormValues) {
    setFormError(null);
    const payload = numberFormToPayload(formValues);
    try {
      if (initial) {
        const patch = numberFormToPatch(formValues, initial);
        if (Object.keys(patch).length === 0) {
          toast.info('Изменений нет');
          navigate('/admin/numbers');
          return;
        }
        await updateNumber({ id: initial.id, changes: patch }).unwrap();
        toast.success(`Номер ${payload.number} обновлён`);
      } else {
        await createNumber(payload).unwrap();
        toast.success(`Номер ${payload.number} добавлен — он уже на витрине`);
      }
      navigate('/admin/numbers');
    } catch (error) {
      setFormError(queryErrorMessage(error as never, 'Не удалось сохранить номер'));
      applyServerFieldErrors(error);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={initial ? 'Редактирование номера' : 'Новый номер'}
        description={
          initial
            ? 'Изменения сохраняются на сервере и сразу появляются на витрине.'
            : 'Заполните карточку — номер появится в каталоге витрины сразу после сохранения.'
        }
        backTo="/admin/numbers"
        backLabel="К номерам"
      >
        <Link to="/admin/numbers" className={buttonVariants({ variant: 'outline' })}>
          Отмена
        </Link>
        <Button type="submit" form={FORM_ID} disabled={isSaving}>
          <Save className="size-4" aria-hidden />
          {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить номер'}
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

        {!categories.isLoading && categories.items.length === 0 ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-bold">Сначала добавьте категорию</p>
              <p className="mt-0.5 leading-relaxed">
                Без категории номер добавить нельзя. Откройте раздел{' '}
                <Link
                  to="/admin/categories"
                  className="font-bold underline decoration-2 underline-offset-2"
                >
                  «Категории»
                </Link>{' '}
                и создайте первую категорию.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="size-5 text-brand-600" aria-hidden />
                  Основное
                </CardTitle>
                <CardDescription>
                  Номер и категория. Любой номер доступен и как eSIM, и в салоне — способ
                  получения покупатель выбирает при оформлении.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="number">Номер телефона</Label>
                    <Button type="button" variant="ghost" size="sm" onClick={normalizeNumber}>
                      <Wand2 className="size-4" aria-hidden />
                      Привести к +7
                    </Button>
                  </div>
                  <Input
                    id="number"
                    placeholder="+7 (999) 777-77-77"
                    inputMode="tel"
                    autoComplete="off"
                    aria-invalid={errors.number ? true : undefined}
                    aria-describedby="number-help"
                    className="h-12 text-base font-semibold tabular-nums"
                    {...register('number', { onBlur: normalizeNumber })}
                  />
                  <div id="number-help" className="space-y-1">
                    {errors.number ? (
                      <FormFieldError id="number-error" message={errors.number.message} />
                    ) : digits.length === 10 ? (
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                        <Badge variant="secondary">Распознано: {formatPhoneDigits(digits)}</Badge>
                        <Badge variant="outline">Суффикс {digits.slice(-4)}</Badge>
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        10 цифр после +7. Пробелы, скобки и дефисы можно вводить как угодно.
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2 sm:max-w-xs">
                  <Label htmlFor="category">Категория</Label>
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="category" aria-invalid={errors.category ? true : undefined}>
                          <SelectValue placeholder="Категория" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.items.map((option) => (
                            <SelectItem key={option.id} value={option.name}>
                              {option.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FormFieldError message={errors.category?.message} />
                </div>

                <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-2.5">
                  <div>
                    <Label htmlFor="active" className="cursor-pointer">
                      Номер активен
                    </Label>
                    <p className="text-xs text-ink-muted">
                      Выключите, чтобы скрыть номер из каталога, не удаляя его.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="active"
                    render={({ field }) => (
                      <Switch
                        id="active"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Номер активен"
                      />
                    )}
                  />
                </div>

                <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-2.5">
                  <div>
                    <Label htmlFor="popular" className="flex cursor-pointer items-center gap-1.5">
                      <Flame className="size-4 text-[#C77A10]" aria-hidden />
                      Популярный на этой неделе
                    </Label>
                    <p className="text-xs text-ink-muted">
                      Номер попадёт в блок «Популярные номера этой недели» на главной странице
                      витрины — сразу после сохранения.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="popular"
                    render={({ field }) => (
                      <Switch
                        id="popular"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Популярный на этой неделе"
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Percent className="size-5 text-brand-600" aria-hidden />
                  Цена и скидка
                </CardTitle>
                <CardDescription>
                  Скидка в процентах применяется к базовой цене. Ручная цена, если задана, перекрывает
                  скидку.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="basePrice">Базовая цена, ₽</Label>
                    <Input
                      id="basePrice"
                      type="number"
                      min={0}
                      max={10_000_000}
                      step={1}
                      inputMode="numeric"
                      aria-invalid={errors.basePrice ? true : undefined}
                      {...register('basePrice', { valueAsNumber: true })}
                    />
                    <FormFieldError message={errors.basePrice?.message} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="discountPercent">Скидка, %</Label>
                    <Input
                      id="discountPercent"
                      type="number"
                      min={0}
                      max={90}
                      step={1}
                      inputMode="numeric"
                      aria-invalid={errors.discountPercent ? true : undefined}
                      {...register('discountPercent', { valueAsNumber: true })}
                    />
                    <FormFieldError message={errors.discountPercent?.message} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="discount-slider">Скидка</Label>
                    <Badge variant={discount > 0 ? 'discount' : 'muted'}>
                      {Math.min(90, Math.max(0, Math.round(discount)))}%
                    </Badge>
                  </div>
                  <Controller
                    control={control}
                    name="discountPercent"
                    render={({ field }) => (
                      <Slider
                        id="discount-slider"
                        min={0}
                        max={90}
                        step={1}
                        value={[Number.isFinite(field.value) ? field.value : 0]}
                        onValueChange={(next) => field.onChange(next[0] ?? 0)}
                        onBlur={field.onBlur}
                        aria-label="Скидка в процентах"
                      />
                    )}
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-line bg-canvas/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="manualPrice">Ручная цена, ₽</Label>
                    {hasManual ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setValue('manualPrice', '', { shouldDirty: true, shouldValidate: true });
                          toast.info('Ручная цена сброшена — снова действует скидка');
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden />
                        Сбросить
                      </Button>
                    ) : null}
                  </div>
                  <Input
                    id="manualPrice"
                    type="text"
                    inputMode="numeric"
                    placeholder="Не задана"
                    aria-invalid={errors.manualPrice ? true : undefined}
                    {...register('manualPrice')}
                  />
                  <FormFieldError message={errors.manualPrice?.message} />
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Ручная цена перекрывает скидку в процентах. Оставьте пустым — цена будет считаться
                    по базовой цене и скидке.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Tag className="size-5 text-brand-600" aria-hidden />
                  Теги и описание
                </CardTitle>
                <CardDescription>Помогают на витрине: их видно на карточке номера.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="tags">Теги</Label>
                  <Input
                    id="tags"
                    placeholder="девятки, повторяющиеся цифры, топ"
                    aria-describedby="tags-help"
                    {...register('tags')}
                  />
                  <p id="tags-help" className="text-xs text-ink-muted">
                    Через запятую. На витрине показываются первые теги карточки.
                  </p>
                  {parseTags(values.tags).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {parseTags(values.tags).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-pill bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <FormFieldError message={errors.tags?.message} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Описание</Label>
                  <Textarea
                    id="description"
                    rows={4}
                    placeholder="Чем хорош номер: почему его легко запомнить, кому подойдёт."
                    aria-invalid={errors.description ? true : undefined}
                    {...register('description')}
                  />
                  <FormFieldError message={errors.description?.message} />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end xl:hidden">
              <Link to="/admin/numbers" className={buttonVariants({ variant: 'outline' })}>
                Отмена
              </Link>
              <Button type="submit" size="lg" disabled={isSaving}>
                <Save className="size-5" aria-hidden />
                {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить номер'}
              </Button>
            </div>
          </div>

          <aside className="xl:sticky xl:top-6">
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                Цена на витрине
              </p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-ink">
                {formatPrice(finalNumberPrice(editorPreviewPrice))}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {hasManual
                  ? 'Действует ручная цена — она перекрывает скидку.'
                  : discount > 0
                    ? `Базовая цена ${formatPrice(editorPreviewPrice.basePrice)} со скидкой −${Math.min(90, Math.max(0, Math.round(discount)))}%.`
                    : 'Скидка не задана — показывается базовая цена.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="secondary">{categoryLabel(values.category)}</Badge>
                <Badge variant="outline">eSIM или салон</Badge>
                {values.active ? (
                  <Badge variant="muted">Активен</Badge>
                ) : (
                  <Badge variant="danger">Скрыт</Badge>
                )}
                {values.popular ? (
                  <Badge variant="mint" className="gap-1">
                    <Flame className="size-3.5" aria-hidden />
                    Популярный
                  </Badge>
                ) : null}
              </div>
              {isDirty ? (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                  Есть несохранённые изменения
                </p>
              ) : null}
            </Card>
          </aside>

          <div className="hidden justify-end gap-2 xl:col-span-2 xl:flex">
            <Link to="/admin/numbers" className={buttonVariants({ variant: 'outline' })}>
              Отмена
            </Link>
            <Button type="submit" disabled={isSaving}>
              <Save className="size-4" aria-hidden />
              {isSaving ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить номер'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
