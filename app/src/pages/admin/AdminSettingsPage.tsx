import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Database,
  HardDrive,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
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
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  selectAdminPassword,
  setAdminPassword,
} from '@/features/session/sessionSlice';
import { selectNumbers } from '@/features/numbers/numbersSlice';
import { selectTariffs } from '@/features/tariffs/tariffsSlice';
import { selectOrders } from '@/features/orders/ordersSlice';
import {
  AdminPageHeader,
  ConfirmDialog,
  FormFieldError,
} from '@/features/admin/components';
import {
  passwordFormSchema,
  type PasswordFormValues,
} from '@/features/admin/schemas';
import { resetDemoData } from '@/features/admin/resetDemoData';
import { STORAGE_KEY } from '@/lib/storage';
import { PERSIST_VERSION } from '@/app/persistence';

/** Настройки: смена пароля, сброс к демо-данным, информация о хранении. */
export default function AdminSettingsPage() {
  const dispatch = useAppDispatch();
  const adminPassword = useAppSelector(selectAdminPassword);
  const numbers = useAppSelector(selectNumbers);
  const tariffs = useAppSelector(selectTariffs);
  const orders = useAppSelector(selectOrders);

  const [resetOpen, setResetOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { current: '', next: '', repeat: '' },
    mode: 'onBlur',
  });

  function onSubmit(values: PasswordFormValues) {
    if (values.current !== adminPassword) {
      setError('current', { type: 'manual', message: 'Текущий пароль неверен' });
      return;
    }
    dispatch(setAdminPassword(values.next));
    reset();
    toast.success('Пароль изменён. Войдите с новым паролем.');
  }

  function handleReset() {
    resetDemoData(dispatch);
    toast.success('Демо-данные восстановлены: номера, тарифы и заказы сброшены');
  }

  return (
    <div>
      <AdminPageHeader
        title="Настройки"
        description="Доступ администратора и управление демо-данными. Всё хранится локально в браузере."
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-5 text-brand-600" aria-hidden />
              Пароль администратора
            </CardTitle>
            <CardDescription>
              Пароль по умолчанию — <code className="font-mono text-brand-800">admin</code>. После
              смены потребуется войти заново.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Текущий пароль</Label>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={errors.current ? true : undefined}
                  {...register('current')}
                />
                <FormFieldError message={errors.current?.message} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="next-password">Новый пароль</Label>
                  <Input
                    id="next-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Минимум 4 символа"
                    aria-invalid={errors.next ? true : undefined}
                    {...register('next')}
                  />
                  <FormFieldError message={errors.next?.message} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="repeat-password">Повторите пароль</Label>
                  <Input
                    id="repeat-password"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={errors.repeat ? true : undefined}
                    {...register('repeat')}
                  />
                  <FormFieldError message={errors.repeat?.message} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheck className="size-4 shrink-0 text-brand-600" aria-hidden />
                  Минимум 4 символа
                </p>
                <Button type="submit">
                  <KeyRound className="size-4" aria-hidden />
                  Сменить пароль
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-red-200">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="size-5 text-red-600" aria-hidden />
                Сброс демо-данных
              </CardTitle>
              <CardDescription>
                Вернёт номера и тарифы к стартовым, удалит все заказы и очистит localStorage (
                <code className="font-mono text-brand-800">{STORAGE_KEY}</code>). Необратимо.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center">
                <div>
                  <p className="text-lg font-extrabold text-ink tabular-nums">{numbers.length}</p>
                  <p className="text-[11px] text-ink-muted">номеров</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-ink tabular-nums">{tariffs.length}</p>
                  <p className="text-[11px] text-ink-muted">тарифов</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-ink tabular-nums">{orders.length}</p>
                  <p className="text-[11px] text-ink-muted">заказов</p>
                </div>
              </div>
              <Button variant="danger" className="w-full" onClick={() => setResetOpen(true)}>
                <RefreshCw className="size-4" aria-hidden />
                Сбросить к демо-данным
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="size-5 text-brand-600" aria-hidden />
                Хранение данных
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm leading-relaxed text-ink-muted">
              <p className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">localStorage</Badge>
                <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-xs text-brand-800">
                  {STORAGE_KEY}
                </code>
                <span className="text-xs">· схема v{PERSIST_VERSION}</span>
              </p>
              <p className="flex items-start gap-2">
                <HardDrive className="mt-0.5 size-4 shrink-0" aria-hidden />
                Сервера нет: номера, тарифы, заказы, корзина и пароль сохраняются в браузере. Изменения
                из админки сразу видны на витрине — стор общий.
              </p>
              <p className="text-xs">
                Чтобы начать с чистого листа, очистите localStorage или нажмите «Сбросить к
                демо-данным».
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Сбросить демо-данные?"
        description={`Все текущие номера, тарифы и заказы будут заменены стартовыми данными, а ключ «${STORAGE_KEY}» очищен. Это действие нельзя отменить.`}
        confirmLabel="Сбросить данные"
        onConfirm={handleReset}
      />
    </div>
  );
}
