import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { login, selectAdminPassword } from '@/features/session/sessionSlice';

/**
 * Экран входа в админку.
 * Пароль сравнивается с сохранённым в sessionSlice (демо, по умолчанию 'admin').
 */
export function AdminLoginPage() {
  const dispatch = useAppDispatch();
  const adminPassword = useAppSelector(selectAdminPassword);
  const reduceMotion = useReducedMotion();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== adminPassword) {
      setError('Неверный пароль. Попробуйте ещё раз.');
      return;
    }
    setError('');
    dispatch(login(password));
    toast.success('Добро пожаловать в админ-панель');
  }

  function fillDemoPassword() {
    setPassword('admin');
    setError('');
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
              Управление номерами, тарифами и заказами. Это демо-проект: данные хранятся в браузере.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Скрытое поле для менеджеров паролей: демо-логин без имени пользователя. */}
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
            </div>

            <Button type="submit" size="lg" className="w-full">
              <KeyRound className="size-5" aria-hidden />
              Войти
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas/70 px-3 py-2.5">
              <p className="text-xs text-ink-muted">
                Демо-пароль:{' '}
                <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-800">
                  admin
                </code>
              </p>
              <Button type="button" variant="ghost" size="sm" onClick={fillDemoPassword}>
                Подставить
              </Button>
            </div>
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
