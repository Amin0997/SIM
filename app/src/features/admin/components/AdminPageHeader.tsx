import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  /** Ссылка «назад» над заголовком (например, из редактора в список). */
  backTo?: string;
  backLabel?: string;
  /** Кнопки действий справа. */
  children?: ReactNode;
  className?: string;
}

/** Единая шапка раздела админки. */
export function AdminPageHeader({
  title,
  description,
  backTo,
  backLabel = 'Назад',
  children,
  className,
}: AdminPageHeaderProps) {
  return (
    <header className={cn('mb-5 sm:mb-6', className)}>
      {backTo ? (
        <Link
          to={backTo}
          className="mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-ink-muted transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">{description}</p>
          ) : null}
        </div>
        {children ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        ) : null}
      </div>
    </header>
  );
}
