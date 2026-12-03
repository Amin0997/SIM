import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { apiSlice, useGetMeQuery, useLogoutMutation } from '@/api/apiSlice';
import { readSessionToken, writeSessionToken } from '@/api/session';
import {
  selectSessionNotice,
  selectSessionStatus,
  sessionCleared,
  sessionEstablished,
  setNotice,
} from '@/features/session/sessionSlice';
import { ADMIN_NAV } from '@/features/admin/constants';
import { AdminRouteSkeleton } from '@/features/admin/components';
import { cn } from '@/lib/utils';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';

/**
 * Корень админки.
 *
 *  - нет сессии → экран входа;
 *  - сессия есть, но не проверена (`restoring`) → проверяем через me()
 *    (GET /api/auth/me в REST, Supabase Auth + is_admin() в Supabase), чтобы
 *    пережить перезагрузку страницы;
 *  - сессия валидна → лэйаут (сайдбар на desktop, нижние табы на mobile).
 */
export default function AdminPage() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectSessionStatus);
  const notice = useAppSelector(selectSessionNotice);

  const me = useGetMeQuery(undefined, {
    skip: status !== 'restoring',
    refetchOnMountOrArgChange: true,
  });

  /**
   * Проверка сохранённого токена один раз на переход в `restoring`:
   *  - 200 → сессия жива, остаёмся в админке;
   *  - 401 → токен истёк/отозван, чистим и показываем вход.
   * Ошибку «сервер недоступен» не считаем истечением сессии — токен остаётся,
   * а пользователь увидит error state внутри разделов.
   */
  useEffect(() => {
    if (status !== 'restoring') return;
    if (!me.isSuccess && !me.isError) return;
    const token = readSessionToken();
    if (me.isSuccess && token) {
      dispatch(sessionEstablished({ token, expiresAt: me.data?.expiresAt ?? null }));
      return;
    }
    const error = me.error;
    const isUnauthorized = typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
    if (isUnauthorized) {
      dispatch(sessionCleared('Сессия истекла — войдите в админ-панель заново'));
      return;
    }
    // Сервер не ответил: токен не отзываем, но и в админку без проверки не пускаем.
    dispatch(sessionCleared('Не удалось проверить сессию: сервер недоступен. Войдите заново.'));
  }, [status, me.isSuccess, me.isError, me.error, me.data, dispatch]);

  if (status === 'restoring') {
    return <AdminSessionSkeleton />;
  }

  if (status !== 'authenticated') {
    return (
      <AdminLoginPage
        key={notice ?? 'login'}
        notice={notice}
        onNoticeShown={() => dispatch(setNotice(null))}
      />
    );
  }

  return <AdminLayout />;
}

/** Экран «проверяем сохранённую сессию» после перезагрузки. */
function AdminSessionSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-6">
      <Brand />
      <div className="w-full max-w-sm space-y-3 rounded-card border border-line bg-surface p-6">
        <Skeleton className="h-5 w-40 rounded-md" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
      <p className="text-sm text-ink-muted" role="status">
        Проверяем сессию…
      </p>
    </div>
  );
}

function AdminLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [logoutRequest] = useLogoutMutation();

  const currentSection =
    [...ADMIN_NAV].reverse().find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)) ??
    ADMIN_NAV[0];

  async function handleLogout() {
    try {
      await logoutRequest().unwrap();
    } catch {
      // Токен мог уже истечь — выходим в любом случае.
    }
    dispatch(sessionCleared());
    writeSessionToken(null);
    dispatch(apiSlice.util.resetApiState());
    navigate('/admin', { replace: true });
    toast.success('Вы вышли из админ-панели');
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#admin-main"
        className="sr-only rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-lift focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        К содержимому
      </a>

      {/* Сайдбар (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-line px-5">
          <Brand />
        </div>

        <div className="px-3 pt-4">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Панель управления
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label="Разделы админки">
          <ul className="space-y-1">
            {ADMIN_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-brand-50 text-brand-800 shadow-xs'
                        : 'text-ink-soft hover:bg-canvas hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={cn('size-5 shrink-0', isActive ? 'text-brand-600' : 'text-ink-muted')}
                        aria-hidden
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="shrink-0 space-y-2 border-t border-line p-3">
          <div className="mb-1 flex items-center gap-2.5 rounded-xl bg-canvas px-3 py-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-500 text-white">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">Администратор</p>
              <p className="truncate text-xs text-ink-muted">MegaTon API</p>
            </div>
          </div>
          <Link
            to="/"
            className={buttonVariants({ variant: 'outline', className: 'w-full justify-start' })}
          >
            <ExternalLink className="size-4" aria-hidden />
            На сайт
          </Link>
          <Button
            variant="ghost"
            className="w-full justify-start text-ink-soft hover:bg-red-50 hover:text-red-700"
            onClick={() => void handleLogout()}
          >
            <LogOut className="size-4" aria-hidden />
            Выйти
          </Button>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-64">
        {/* Шапка (mobile/tablet) */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Brand textClassName="text-lg" iconClassName="h-8" />
            <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">
              {currentSection.label}
            </Badge>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              to="/"
              className={buttonVariants({ variant: 'outline', size: 'icon' })}
              aria-label="Перейти на сайт"
            >
              <ExternalLink className="size-5" aria-hidden />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void handleLogout()}
              aria-label="Выйти из админки"
            >
              <LogOut className="size-5" aria-hidden />
            </Button>
          </div>
        </header>

        <main
          id="admin-main"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
        >
          <Suspense fallback={<AdminRouteSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Нижние табы (mobile/tablet) */}
      <nav
        aria-label="Разделы админки"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      >
        <div className="safe-bottom mx-auto flex max-w-lg overflow-x-auto">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 min-w-[58px] flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold leading-none transition-colors sm:text-[11px]',
                  isActive ? 'text-brand-700' : 'text-ink-muted hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn('size-5', isActive ? 'text-brand-600' : 'text-ink-muted')}
                    strokeWidth={isActive ? 2.4 : 2}
                    aria-hidden
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
