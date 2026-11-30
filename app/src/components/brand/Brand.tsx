import { Link } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BRAND_NAME, BRAND_SUFFIX } from '@/lib/constants';

interface BrandProps {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  /** Тёмный вариант для футера: светлый вордмарк и мятный «sim». */
  inverse?: boolean;
}

/**
 * Логотип-плейсхолдер + вордмарк старого сайта:
 * зелёный закруглённый квадрат 40×40 (radius 13) и «MegaTon» + «sim» надстрочником.
 */
export function Brand({ className, iconClassName, textClassName, inverse = false }: BrandProps) {
  return (
    <Link
      to="/"
      aria-label={`${BRAND_NAME}${BRAND_SUFFIX} — на главную`}
      className={cn('group inline-flex min-h-11 shrink-0 items-center rounded-[14px]', className)}
    >
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-[13px] bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_6px_16px_-9px_rgba(0,185,86,0.6)] transition-transform duration-160 group-hover:scale-[1.04] motion-reduce:transform-none max-md:size-9 max-md:rounded-[11px]',
          iconClassName,
        )}
      >
        <Smartphone className="size-[22px] max-md:size-5" strokeWidth={2.2} aria-hidden />
      </span>
      <span
        className={cn(
          'ml-2.5 inline-flex items-baseline gap-[3px] whitespace-nowrap leading-none',
          textClassName,
        )}
      >
        <span
          className={cn(
            'text-[23px] font-extrabold leading-none tracking-[-0.03em] max-md:text-[19px]',
            inverse ? 'text-mint-ink' : 'text-ink',
          )}
        >
          {BRAND_NAME}
        </span>
        <span
          className={cn(
            'translate-y-[-6px] text-[10.5px] font-extrabold uppercase leading-none tracking-[0.08em] max-md:translate-y-[-5px] max-md:text-[9px]',
            inverse ? 'text-footer-link-hover' : 'text-accent-dark',
          )}
        >
          {BRAND_SUFFIX}
        </span>
      </span>
    </Link>
  );
}
