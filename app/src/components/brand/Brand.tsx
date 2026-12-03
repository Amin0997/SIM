import { Link } from 'react-router-dom';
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
 * Логотип MegaTon (SIM-карта, logo.png) + вордмарк: «MegaTon» + «sim»
 * надстрочником. Тот же файл используется в футере, карточках тарифов и фавиконе.
 */
export function Brand({ className, iconClassName, textClassName, inverse = false }: BrandProps) {
  return (
    <Link
      to="/"
      aria-label={`${BRAND_NAME}${BRAND_SUFFIX} — на главную`}
      className={cn('group inline-flex min-h-11 shrink-0 items-center rounded-[14px]', className)}
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt=""
        width={40}
        height={29}
        className={cn(
          'h-10 w-auto shrink-0 object-contain transition-transform duration-160 group-hover:scale-[1.04] motion-reduce:transform-none max-md:h-9',
          iconClassName,
        )}
        aria-hidden
      />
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
