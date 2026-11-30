import * as React from 'react';
import { cn } from '@/lib/utils';

/** Многострочное поле: тот же старый стиль, что и Input, с мягким «раскрытием» фокуса. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-28 w-full rounded-md border-2 border-line-strong bg-surface px-3.5 py-3 text-base leading-relaxed text-ink',
        'transition-[border-color,box-shadow,background-color,color] duration-200 ease-out',
        'placeholder:text-[#677B71]',
        'hover:border-[#AFCCBC]',
        'focus-visible:border-accent focus-visible:bg-white focus-visible:outline-none focus-visible:shadow-[0_0_0_4px_rgba(0,185,86,0.14)]',
        'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70',
        'aria-invalid:border-bad aria-invalid:bg-[#FDF2F1]',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
