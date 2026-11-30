import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, ShieldCheck, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui';
import { useChangePasswordMutation } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { useAppDispatch } from '@/app/hooks';
import { sessionEstablished } from '@/features/session/sessionSlice';
import { AdminPageHeader, FormFieldError } from '@/features/admin/components';
import { passwordFormSchema, type PasswordFormValues } from '@/features/admin/schemas';

/**
 * Настройки: только смена пароля администратора (через API).
 * Блок «Сброс демо-данных» и информация про localStorage убраны: данные
 * хранятся на сервере, а сброс делается на бэкенде (`npm run seed`).
 */
export default function AdminSettingsPage() {
  const dispatch = useAppDispatch();
  const [changePassword, changeState] = useChangePasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);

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

  async function onSubmit(values: PasswordFormValues) {
    setFormError(null);
    try {
      const result = await changePassword({
        currentPassword: values.current,
        newPassword: values.next,
      }).unwrap();
      // Сервер отзывает старые токены и выдаёт новый — сразу подставляем его.
      dispatch(sessionEstablished({ token: result.token, expiresAt: result.expiresAt }));
      reset();
      toast.success('Пароль изменён', {
        description: 'Новый пароль действует сразу, старые сессии закрыты.',
      });
    } catch (error) {
      const message = queryErrorMessage(error as never, 'Не удалось сменить пароль');
      setFormError(message);
      if (message.toLowerCase().includes('текущ')) {
        setError('current', { type: 'server', message: 'Текущий пароль неверен' });
      }
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Настройки"
        description="Доступ администратора. Пароль хранится в виде хэша на сервере."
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
              смены старые сессии закрываются, текущая продлевается автоматически.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              {formError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                >
                  {formError}
                </p>
              ) : null}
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheck className="size-4 shrink-0 text-brand-600" aria-hidden />
                  Минимум 4 символа
                </p>
                <Button type="submit" disabled={changeState.isLoading}>
                  <KeyRound className="size-4" aria-hidden />
                  {changeState.isLoading ? 'Сохраняем…' : 'Сменить пароль'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <UploadCloud className="size-5 text-brand-600" aria-hidden />
              Где хранятся данные
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed text-ink-muted">
            <p>
              Номера, тарифы и заказы хранятся на сервере в JSON-базе{' '}
              <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-xs text-brand-800">
                server/data/db.json
              </code>
              . Админка и витрина работают с одним API, поэтому изменения видны сразу и на любом
              устройстве.
            </p>
            <p className="text-xs">
              Сброс к демо-набору выполняется на сервере командой{' '}
              <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-xs text-brand-800">
                cd server &amp;&amp; npm run seed
              </code>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
