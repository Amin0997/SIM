import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { logout, selectIsAuthenticated } from '@/features/session/sessionSlice';
import { ADMIN_NAV } from '@/features/admin/constants';
import { AdminRouteSkeleton } from '@/features/admin/components';
import { cn } from '@/lib/utils';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';

/**
 * Корень админки: неавторизованным показывает экран входа,
 * авторизованным — лэйаут (сайдбар на desktop, нижние табы на mobile) и вложенный раздел.
 */
export default function AdminPage() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  return isAuthenticated ? <AdminLayout /> : <AdminLoginPage />;
}

function AdminLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const currentSection =
    [...ADMIN_NAV].reverse().find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)) ??
    ADMIN_NAV[0];

  function handleLogout() {
    dispatch(logout());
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
              <p className="truncate text-xs text-ink-muted">Демо-режим</p>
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
            onClick={handleLogout}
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
            <Brand textClassName="text-lg" iconClassName="size-8" />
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
            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Выйти из админки">
              <LogOut className="size-5" aria-hidden />
            </Button>
          </div>
        </header>

        <main
          id="admin-main"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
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
        <div className="safe-bottom mx-auto grid max-w-lg grid-cols-5">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold leading-none transition-colors',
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
