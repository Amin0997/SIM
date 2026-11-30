import { Link } from 'react-router-dom';
import { ArrowRight, Check, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { useCartLines } from '@/api/hooks';
import { CATEGORY_LABELS, cn } from '@/lib/utils';

/** Панель выбранного номера на странице тарифов (шаг 2) — как `cart-num` / `selected-panel`. */
export function SelectedNumberPanel({ className }: { className?: string }) {
  const { lines, isLoading } = useCartLines();
  const numberLines = lines.filter((line) => line.kind === 'number');
  const first = numberLines[0];

  // Каталог ещё грузится — показываем скелетон, чтобы не пугать «сначала выберите номер».
  if (isLoading) {
    return (
      <div
        className={cn(
          'flex min-h-[76px] items-center gap-3 rounded-md border-[1.5px] border-line bg-surface px-4 py-3.5',
          className,
        )}
        aria-busy="true"
      >
        <span className="size-11 shrink-0 animate-pulse rounded-full bg-brand-100 motion-reduce:animate-none" />
        <span className="h-4 w-56 max-w-full animate-pulse rounded-pill bg-brand-100 motion-reduce:animate-none" />
        <span className="sr-only">Загрузка выбранного номера</span>
      </div>
    );
  }

  if (!first || !first.number) {
    return (
      <div
        className={cn(
          'flex flex-col gap-3 rounded-md border-[1.5px] border-dashed border-line-strong bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[15px] border-[1.5px] border-line-strong bg-surface-2 text-ink-muted">
            <Smartphone className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[15.5px] font-bold text-ink">Сначала выберите номер</p>
            <p className="mt-0.5 text-[14px] leading-snug text-ink-muted">
              Тариф подключается к номеру из шага 1. Выберите его — и вернитесь сюда.
            </p>
          </div>
        </div>
        <Link
          to="/numbers"
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'shrink-0')}
        >
          Выбрать номер
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-md border-2 border-accent bg-accent-tint px-4 py-3 text-ink sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-accent-deeper">
            Шаг 1 · выбранный номер
          </span>
          <b className="whitespace-nowrap text-[19px] font-extrabold tracking-[-0.01em] text-ink tabular-nums">
            {first.number.number}
          </b>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-semibold text-ink-soft">
            {CATEGORY_LABELS[first.number.category]}
            {numberLines.length > 1 ? (
              <Badge variant="outline" size="sm" className="bg-white">
                + ещё {numberLines.length - 1}
              </Badge>
            ) : null}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1.5 text-[13px] font-extrabold text-accent-deeper">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
          В корзине
        </span>
        <Link to="/numbers" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          Выбрать другой
        </Link>
      </div>
    </div>
  );
}
