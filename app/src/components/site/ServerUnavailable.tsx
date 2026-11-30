import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ServerUnavailableProps {
  /** Текст ошибки (сервер недоступен / 500 / нет данных). */
  message: string;
  title?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  icon?: LucideIcon;
  className?: string;
}

/**
 * Понятное состояние «сервер недоступен» на витрине: без падения UI и
 * с подсказкой запустить бэкенд. Используется вместо пустого списка.
 * Оформление — в старой теме: большая пунктирная карточка, «объёмная» кнопка.
 */
export function ServerUnavailable({
  message,
  title = 'Сервер временно недоступен',
  onRetry,
  isRetrying = false,
  icon: Icon = AlertTriangle,
  className,
}: ServerUnavailableProps) {
  return (
    <div
      role="alert"
      className={cn(
        'grid justify-items-center gap-2.5 rounded-xl border-2 border-dashed border-line-strong bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      <span className="mb-1 grid size-14 place-items-center rounded-[18px] border-[1.5px] border-[#F0DDB5] bg-[#FFF6E6] text-star">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="text-[22px] font-extrabold tracking-tight text-ink">{title}</p>
      <p className="max-w-md text-[15.5px] leading-relaxed text-ink-soft">{message}</p>
      {onRetry ? (
        <Button variant="ghost" onClick={onRetry} disabled={isRetrying} className="mt-2">
          <RefreshCw className={cn('size-[18px]', isRetrying && 'animate-spin')} aria-hidden />
          {isRetrying ? 'Повторяем…' : 'Повторить'}
        </Button>
      ) : null}
    </div>
  );
}
