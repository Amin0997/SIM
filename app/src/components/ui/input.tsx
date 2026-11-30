import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Поле ввода старого сайта: 2px рамка, радиус 18px, высота 50px, зелёный фокус.
 * Фокус «раскрывается» мягко: рамка + box-shadow 4px за 200 мс, без сдвига размера.
 */
export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex min-h-[50px] w-full rounded-md border-2 border-line-strong bg-surface px-3.5 py-2.5 text-base text-ink shadow-none',
        'transition-[border-color,box-shadow,background-color,color] duration-200 ease-out',
        'placeholder:text-[#677B71]',
        'hover:border-[#AFCCBC]',
        'focus-visible:border-accent focus-visible:bg-white focus-visible:outline-none focus-visible:ring-0 focus-visible:shadow-[0_0_0_4px_rgba(0,185,86,0.14)]',
        'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70',
        /* 20px-радиокнопки/чекбоксы: прозрачный «хит-бокс» до 44px вокруг */
        'accent-accent [&[type=checkbox]]:size-5 [&[type=radio]]:size-5 [&[type=checkbox]]:shadow-[0_0_0_12px_transparent] [&[type=radio]]:shadow-[0_0_0_12px_transparent]',
        'aria-invalid:border-bad aria-invalid:bg-[#FDF2F1] aria-invalid:focus-visible:shadow-[0_0_0_4px_rgba(179,38,30,0.14)]',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
