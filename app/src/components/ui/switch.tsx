import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

/**
 * Переключатель старого сайта: компактный трек 44×24, круглый белый thumb 18px,
 * плавный сдвиг (200 мс, ease-out) и мягкая смена цветов трека/рамки.
 * Тап-таргет ≥44px даёт невидимый `::before`, сам трек при этом остаётся аккуратным.
 * Radix сам проставляет role="switch" и aria-checked; подпись связывается по `id`.
 */
export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'group/switch relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border-2 border-transparent p-0.5',
      'transition-[background-color,border-color,box-shadow] duration-200 ease-out',
      'focus-visible:outline-none focus-visible:shadow-[0_0_0_4px_rgba(108,44,145,0.24)]',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=checked]:hover:bg-brand-500',
      'data-[state=unchecked]:border-line-strong data-[state=unchecked]:bg-line-strong data-[state=unchecked]:hover:bg-[#BBD7C7]',
      /* невидимый хит-бокс 44px по высоте и +8px по бокам */
      'before:absolute before:inset-x-[-4px] before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[""]',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none relative block size-[18px] rounded-pill bg-white shadow-[0_1px_3px_rgba(12,48,28,0.32)] ring-0',
        'transition-transform duration-200 ease-[cubic-bezier(0.22,0.8,0.3,1)]',
        'group-active/switch:scale-[0.92] group-active/switch:duration-100',
        'data-[state=checked]:translate-x-[18px] data-[state=unchecked]:translate-x-0',
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;
