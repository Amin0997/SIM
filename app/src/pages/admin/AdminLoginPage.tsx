import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck, WifiOff } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui';
import { useLoginMutation } from '@/api/apiSlice';
import { IS_SUPABASE_MODE } from '@/api/config';
import { queryErrorMessage } from '@/api/errors';
import { useAppDispatch } from '@/app/hooks';
import { sessionEstablished } from '@/features/session/sessionSlice';

/**
 * Экран входа в админку.
 *
 * В интерфейсе только пароль — email администратора задаётся окружением:
 *  - REST (`VITE_SUPABASE_*` не заданы): пароль проверяет сервер
 *    (POST /api/auth/login), в ответ приходит подписанный токен, он сохраняется
 *    в localStorage (`megaton:token`) и уходит в запросах как `Authorization: Bearer`;
 *  - Supabase: `signInWithPassword` с email из `VITE_ADMIN_EMAIL`
 *    (по умолчанию admin@megaton.local), сессию persит supabase-js.
 * Неверный пароль — 401 с текстом «Неверный пароль»; выключенный REST-сервер —
 * понятная подсказка запустить бэкенд.
 */
interface AdminLoginPageProps {
  /** Причина, по которой пользователь оказался здесь (сессия истекла). */
  notice?: string | null;
  /** Уведомить стор, что баннер показан (чтобы не висел после F5). */
  onNoticeShown?: () => void;
}

export function AdminLoginPage({ notice = null, onNoticeShown }: AdminLoginPageProps) {
  const dispatch = useAppDispatch();
  const reduceMotion = useReducedMotion();
  const [login, loginState] = useLoginMutation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const isSubmitting = loginState.isLoading;
  const isNetworkFailure =
    typeof loginState.error === 'object' &&
    loginState.error !== null &&
    'status' in loginState.error &&
    (loginState.error.status === 'CUSTOM_ERROR' || loginState.error.status === 'FETCH_ERROR');

  function dismissNotice() {
    if (notice) onNoticeShown?.();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.trim() === '') {
      setError('Введите пароль');
      return;
    }
    setError('');
    dismissNotice();
    try {
      const result = await login({ password }).unwrap();
      dispatch(sessionEstablished({ token: result.token, expiresAt: result.expiresAt }));
      toast.success('Добро пожаловать в админ-панель');
    } catch (loginError) {
      setError(queryErrorMessage(loginError as never, 'Не удалось войти. Попробуйте ещё раз.'));
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-24 size-[420px] rounded-full bg-brand-100/70 blur-3xl"
      />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>

        <Card className="p-6 shadow-lift sm:p-8">
          <div className="mb-5 flex flex-col items-start gap-2">
            <Badge variant="secondary">
              <ShieldCheck className="size-3" aria-hidden />
              Админка
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">Вход в админ-панель</h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              {IS_SUPABASE_MODE
                ? 'Управление номерами, тарифами и заказами. Вход по паролю администратора.'
                : 'Управление номерами, тарифами и заказами. Нужен запущенный бэкенд MegaTon API.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {notice ? (
              <p
                role="status"
                className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-amber-900"
              >
                {notice}
              </p>
            ) : null}
            {/* Скрытое поле для менеджеров паролей: логин без имени пользователя. */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value="admin"
              readOnly
              tabIndex={-1}
              aria-hidden
              className="hidden"
            />
            <div className="space-y-2">
              <Label htmlFor="admin-password">Пароль</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden
                />
                <Input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  placeholder="Введите пароль"
                  className="h-12 pl-10 pr-12"
                  value={password}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'admin-password-error' : undefined}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError('');
                    dismissNotice();
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-brand-50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {error ? (
                <p
                  id="admin-password-error"
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                >
                  {error}
                </p>
              ) : null}
              {isNetworkFailure && !IS_SUPABASE_MODE ? (
                <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  <WifiOff className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  Запустите API: <code className="font-mono">cd server &amp;&amp; npm run dev</code>
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <KeyRound className="size-5" aria-hidden />
              {isSubmitting ? 'Проверяем…' : 'Войти'}
            </Button>

            {/* Демо-пароль — только для локального REST-режима: в проде пароль
                администратора Supabase задаётся при создании учётной записи. */}
            {!IS_SUPABASE_MODE ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas/70 px-3 py-2.5">
                <p className="text-xs text-ink-muted">
                  Демо-пароль:{' '}
                  <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-800">
                    admin
                  </code>
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPassword('admin');
                    setError('');
                  }}
                >
                  Подставить
                </Button>
              </div>
            ) : null}
          </form>
        </Card>

        <div className="mt-5 flex justify-center">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink-muted transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Вернуться на сайт
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
