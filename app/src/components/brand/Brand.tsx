import { Link } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BRAND_NAME, BRAND_SUFFIX } from '@/lib/constants';

interface BrandProps {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
}

/** Логотип-плейсхолдер + вордмарк «MegaTon» с маленьким «sim». */
export function Brand({ className, iconClassName, textClassName }: BrandProps) {
  return (
    <Link
      to="/"
      aria-label={`${BRAND_NAME}${BRAND_SUFFIX} — на главную`}
      className={cn('group inline-flex items-center gap-2.5', className)}
    >
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-soft transition-transform duration-200 group-hover:scale-105',
          iconClassName,
        )}
      >
        <Smartphone className="size-5" strokeWidth={2.2} aria-hidden />
      </span>
      <span
        className={cn(
          'text-xl font-extrabold leading-none tracking-tight text-ink',
          textClassName,
        )}
      >
        {BRAND_NAME}
        <span className="ml-0.5 text-[0.6em] font-semibold tracking-wide text-brand-600">
          {BRAND_SUFFIX}
        </span>
      </span>
    </Link>
  );
}
