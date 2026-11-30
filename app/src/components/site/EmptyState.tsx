import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

/** Пустое состояние старого сайта: пунктирная рамка, иконка в мятной плашке. */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'grid justify-items-center gap-2.5 rounded-xl border-2 border-dashed border-line-strong bg-surface px-[clamp(20px,3vw,34px)] py-[clamp(28px,5vw,56px)] text-center',
        className,
      )}
    >
      <span className="mb-1 grid size-12 place-items-center rounded-[15px] border-[1.5px] border-accent-tint-border bg-accent-tint text-accent-deeper">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="text-[23px] font-extrabold tracking-tight text-ink">{title}</h3>
      <p className="max-w-[46ch] text-pretty text-base leading-relaxed text-ink-soft">{description}</p>
      {action ? <div className="mt-2.5">{action}</div> : null}
    </div>
  );
}
