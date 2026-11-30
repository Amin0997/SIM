import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AdminErrorStateProps {
  /** Текст ошибки (например, «Сервер недоступен…»). */
  message: string;
  title?: string;
  /** Повторить запрос. */
  onRetry?: () => void;
  /** Идёт повторная попытка — кнопка блокируется. */
  isRetrying?: boolean;
  className?: string;
}

/**
 * Единое состояние ошибки в админке: сервер недоступен / запрос упал.
 * Показывает причину и кнопку «Повторить», не ломая разметку страницы.
 */
export function AdminErrorState({
  message,
  title = 'Не удалось загрузить данные',
  onRetry,
  isRetrying = false,
  className,
}: AdminErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border-2 border-red-200 bg-red-50/60 px-5 py-12 text-center',
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-2xl bg-surface text-red-600 shadow-soft">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <p className="text-base font-bold text-ink">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-ink-soft">{message}</p>
      {onRetry ? (
        <Button variant="outline" disabled={isRetrying} onClick={onRetry} className="mt-1">
          <RefreshCw className={cn('size-4', isRetrying && 'animate-spin')} aria-hidden />
          {isRetrying ? 'Повторяем…' : 'Повторить'}
        </Button>
      ) : null}
    </div>
  );
}
