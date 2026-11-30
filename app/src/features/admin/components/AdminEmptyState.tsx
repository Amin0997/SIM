import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AdminEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  /** Кнопки/ссылки под текстом. */
  children?: ReactNode;
  className?: string;
}

/** Пустое состояние списков админки. */
export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line-strong bg-surface/60 px-5 py-12 text-center',
        className,
      )}
    >
      <span className="mb-1 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="text-base font-bold text-ink">{title}</p>
      {description ? (
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>
      ) : null}
      {children ? <div className="mt-3 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
