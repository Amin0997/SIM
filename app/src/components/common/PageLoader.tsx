import { Skeleton } from '@/components/ui/skeleton';

/** Фолбэк для Suspense: лёгкий скелетон страницы.
 *  Занимает высоту экрана, чтобы футер не «прыгал» при подгрузке чанка (CLS). */
export function PageLoader() {
  return (
    <div
      className="mx-auto min-h-dvh w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      role="status"
      aria-label="Загрузка страницы"
    >
      <div className="flex flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-12 w-full max-w-xl" />
        <Skeleton className="h-5 w-full max-w-2xl" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="hidden h-48 w-full sm:block" />
          <Skeleton className="hidden h-48 w-full lg:block" />
        </div>
      </div>
      <span className="sr-only">Загрузка…</span>
    </div>
  );
}
