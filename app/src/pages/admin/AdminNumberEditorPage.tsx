import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  addNumber,
  selectNumberById,
  updateNumber,
} from '@/features/numbers/numbersSlice';
import {
  AdminEmptyState,
  AdminPageHeader,
  FormFieldError,
  NumberPreviewCard,
} from '@/features/admin/components';
import { CATEGORY_OPTIONS, FORMAT_OPTIONS } from '@/features/admin/constants';
import {
  EMPTY_NUMBER_FORM,
  numberFormSchema,
  numberFormToPayload,
  numberToFormValues,
  parseTags,
  type NumberFormValues,
} from '@/features/admin/schemas';
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  digitsFromPhone,
  formatPhoneDigits,
} from '@/lib/utils';

const FORM_ID = 'number-editor-form';

/** Редактор номера: создание (/admin/numbers/new) и правка (/admin/numbers/:id). */
export default function AdminNumberEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <NumberEditor key={id ?? 'new'} id={id} />;
}

function NumberEditor({ id }: { id?: string }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const existing = useAppSelector((state) => (id ? selectNumberById(state, id) : undefined));

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<NumberFormValues>({
    resolver: zodResolver(numberFormSchema),
    defaultValues: existing ? numberToFormValues(existing) : EMPTY_NUMBER_FORM,
    mode: 'onBlur',
  });

  const values = watch();

  useEffect(() => {
    if (existing) reset(numberToFormValues(existing));
  }, [existing, reset]);

  if (id && !existing) {
    return (
      <div>
        <AdminPageHeader title="Номер не найден" backTo="/admin/numbers" backLabel="К номерам" />
        <AdminEmptyState
          icon={Smartphone}
          title="Такого номера нет"
          description="Возможно, он был удалён. Вернитесь к списку и выберите другой номер."
        >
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

  function normalizeNumber() {
    const current = digitsFromPhone(values.number);
    if (current.length === 10) {
      setValue('number', formatPhoneDigits(current), { shouldValidate: true, shouldDirty: true });
    }
  }

  function onSubmit(formValues: NumberFormValues) {
    const payload = numberFormToPayload(formValues, existing);
    if (existing) {
      dispatch(updateNumber({ id: existing.id, changes: payload }));
      toast.success(`Номер ${payload.number} обновлён`);
    } else {
      dispatch(addNumber(payload));
      toast.success(`Номер ${payload.number} добавлен — он уже на витрине`);
    }
    navigate('/admin/numbers');
  }

  return (
    <div>
      <AdminPageHeader
        title={existing ? 'Редактирование номера' : 'Новый номер'}
        description={
          existing
            ? 'Изменения сразу попадут в каталог витрины и сохранятся в localStorage.'
            : 'Заполните карточку — номер появится в каталоге витрины сразу после сохранения.'
        }
        backTo="/admin/numbers"
        backLabel="К номерам"
      >
        <Link to="/admin/numbers" className={buttonVariants({ variant: 'outline' })}>
          Отмена
        </Link>
        <Button type="submit" form={FORM_ID}>
          <Save className="size-4" aria-hidden />
          {existing ? 'Сохранить' : 'Добавить номер'}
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
                <Smartphone className="size-5 text-brand-600" aria-hidden />
                Основное
              </CardTitle>
              <CardDescription>Номер, категория и способ получения.</CardDescription>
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
                  {...register('number', {
                    onBlur: normalizeNumber,
                  })}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="category">Категория</Label>
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger
                          id="category"
                          aria-invalid={errors.category ? true : undefined}
                        >
                          <SelectValue placeholder="Категория" />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORY_OPTIONS.map((option) => (
                            <SelectItem key={option} value={option}>
                              {CATEGORY_LABELS[option]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FormFieldError message={errors.category?.message} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="format">Формат получения</Label>
                  <Controller
                    control={control}
                    name="format"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="format">
                          <SelectValue placeholder="Формат" />
                        </SelectTrigger>
                        <SelectContent>
                          {FORMAT_OPTIONS.map((option) => (
                            <SelectItem key={option} value={option}>
                              {FORMAT_LABELS[option]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FormFieldError message={errors.format?.message} />
                </div>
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Percent className="size-5 text-brand-600" aria-hidden />
                Цена и скидка
              </CardTitle>
              <CardDescription>
                Скидка в процентах применяется к базовой цене. Ручная цена, если задана, перекрывает скидку.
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
                    −{Math.min(90, Math.max(0, Math.round(discount)))}%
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
                <p className="text-xs text-ink-muted">
                  Скидка 0–90%. Итоговая цена на витрине:{' '}
                  <span className="font-semibold text-ink">
                    {hasManual
                      ? 'по ручной цене'
                      : `базовая минус ${Math.min(90, Math.max(0, Math.round(discount)))}%`}
                  </span>
                  .
                </p>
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
                Оформление карточки
              </CardTitle>
              <CardDescription>Теги и описание помогают на витрине.</CardDescription>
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
            <Button type="submit" size="lg">
              <Save className="size-5" aria-hidden />
              {existing ? 'Сохранить' : 'Добавить номер'}
            </Button>
          </div>
        </div>

        <div className="xl:sticky xl:top-6">
          <NumberPreviewCard values={values} />
          <p className="mt-3 px-1 text-xs leading-relaxed text-ink-muted">
            Предпросмотр считает итоговую цену так же, как витрина: ручная цена побеждает, иначе
            базовая цена со скидкой.
          </p>
        </div>

        <div className="hidden justify-end gap-2 xl:col-span-2 xl:flex">
          <Link to="/admin/numbers" className={buttonVariants({ variant: 'outline' })}>
            Отмена
          </Link>
          <Button type="submit">
            <Save className="size-4" aria-hidden />
            {existing ? 'Сохранить' : 'Добавить номер'}
          </Button>
        </div>
      </form>
    </div>
  );
}
