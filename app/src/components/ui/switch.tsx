import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

/** Переключатель: зелёный в положении «вкл», светлый трек — «выкл». Тап-таргет 44px. */
export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-11 w-14 shrink-0 cursor-pointer items-center rounded-pill border-2 border-transparent p-0 transition-colors duration-160',
      'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'data-[state=checked]:bg-accent data-[state=unchecked]:bg-line-strong',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none block size-6 rounded-pill bg-white shadow-[0_2px_6px_rgba(12,48,28,0.25)] ring-0 transition-transform duration-160',
        'data-[state=checked]:translate-x-[22px] data-[state=unchecked]:translate-x-0.5',
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;
