import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** Скелетон раздела админки: показывается, пока грузится lazy-страница. */
export function AdminRouteSkeleton() {
  return (
    <div className="animate-in fade-in-0 duration-200" aria-busy="true" aria-live="polite">
      <span className="sr-only">Загрузка раздела…</span>
      <div className="mb-6 space-y-2.5">
        <Skeleton className="h-4 w-24 rounded-md" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="flex items-center gap-3.5 p-5">
            <Skeleton className="size-11 shrink-0" />
            <div className="w-full space-y-2">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="h-6 w-16 rounded-md" />
            </div>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <Skeleton className="h-11 w-full sm:max-w-xs" />
          <Skeleton className="h-11 w-full sm:w-40" />
          <Skeleton className="h-11 w-full sm:w-40" />
        </div>
        <div className="space-y-1 p-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-xl px-2 py-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
              <Skeleton className="hidden h-6 w-20 rounded-pill sm:block" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
