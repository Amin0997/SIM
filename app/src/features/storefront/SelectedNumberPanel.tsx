import { Link } from 'react-router-dom';
import { ArrowRight, Check, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { useAppSelector } from '@/app/hooks';
import { selectCartLines } from '@/features/cart/cartSelectors';
import { CATEGORY_LABELS, FORMAT_LABELS, cn } from '@/lib/utils';

/** Панель выбранного номера на странице тарифов (шаг 2). */
export function SelectedNumberPanel({ className }: { className?: string }) {
  const lines = useAppSelector(selectCartLines);
  const numberLines = lines.filter((line) => line.kind === 'number');
  const first = numberLines[0];

  if (!first || !first.number) {
    return (
      <div
        className={cn(
          'flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-5',
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Smartphone className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Сначала выберите номер</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              Тариф подключается к номеру из шага 1. Выберите его — и вернитесь сюда.
            </p>
          </div>
        </div>
        <Link
          to="/numbers"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0')}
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
        'flex flex-col gap-4 rounded-card border border-brand-200 bg-brand-50/70 p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-5',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-brand-600 shadow-soft">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
            Шаг 1 · выбранный номер
          </p>
          <p className="mt-1 text-xl font-extrabold tracking-tight text-ink tabular-nums">
            {first.number.number}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span>
              {CATEGORY_LABELS[first.number.category]} · {FORMAT_LABELS[first.number.format]}
            </span>
            {numberLines.length > 1 ? (
              <Badge variant="secondary" className="bg-surface">
                + ещё {numberLines.length - 1}
              </Badge>
            ) : null}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1 bg-surface">
          <Check className="size-3" aria-hidden />
          В корзине
        </Badge>
        <Link to="/numbers" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          Выбрать другой
        </Link>
      </div>
    </div>
  );
}
