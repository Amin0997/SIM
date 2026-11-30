import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AdminErrorState } from '@/features/admin/components/AdminErrorState';
import type { QueryStatus } from '@/api/hooks';

interface AdminServerGateProps {
  status: QueryStatus;
  /** Скелетон конкретного раздела на время загрузки. */
  skeleton?: ReactNode;
  /** Чего не хватает — показываем в тексте ошибки. */
  subject?: string;
  children: ReactNode;
}

/**
 * Обёртка для экранов, которым нужны данные с сервера:
 *  - загрузка → скелетон;
 *  - ошибка (сервер выключен, 500, нет доступа) → сообщение + «Повторить»;
 *  - данные → сам экран.
 * Пока данные уже есть, фоновое обновление не скрывает содержимое.
 */
export function AdminServerGate({ status, skeleton, subject = 'данные', children }: AdminServerGateProps) {
  if (status.isLoading && !status.isError) {
    return <>{skeleton ?? <DefaultAdminContentSkeleton />}</>;
  }
  if (status.isError) {
    return (
      <AdminErrorState
        title={`Не удалось загрузить ${subject}`}
        message={status.errorMessage ?? 'Попробуйте обновить страницу.'}
        onRetry={status.refetch}
        isRetrying={status.isFetching}
      />
    );
  }
  return <>{children}</>;
}

/** Нейтральный скелетон «шапка + карточка». */
export function DefaultAdminContentSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-in fade-in-0 duration-200">
      <span className="sr-only">Загрузка данных…</span>
      <div className="mb-5 space-y-2.5">
        <Skeleton className="h-8 w-56 max-w-full rounded-md" />
        <Skeleton className="h-4 w-72 max-w-full rounded-md" />
      </div>
      <Card className="space-y-3 p-4">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40 max-w-full rounded-md" />
              <Skeleton className="h-3 w-24 rounded-md" />
            </div>
            <Skeleton className="h-6 w-16 rounded-pill" />
          </div>
        ))}
      </Card>
    </div>
  );
}
