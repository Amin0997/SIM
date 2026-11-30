import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

/**
 * Слайдер старого сайта: толстая дорожка 10px, белый «большой» бегунок
 * с зелёной обводкой.
 */
export const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => {
  const thumbCount = props.value?.length ?? props.defaultValue?.length ?? 1;
  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn(
        'relative flex w-full touch-none select-none items-center py-2',
        // вертикальный хит-бокс 44px для бегунков
        '[&_[role=slider]]:before:absolute [&_[role=slider]]:before:-inset-x-1.5 [&_[role=slider]]:before:-inset-y-1.5 [&_[role=slider]]:before:content-[""]',
        'data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2.5 w-full grow overflow-hidden rounded-md bg-accent-tint">
        <SliderPrimitive.Range className="absolute h-full bg-accent" />
      </SliderPrimitive.Track>
      {Array.from({ length: thumbCount }, (_, index) => (
        <SliderPrimitive.Thumb
          key={index}
          className="relative block size-9 rounded-pill border-4 border-accent bg-white shadow-[0_3px_8px_rgba(0,122,61,0.35)] transition-[transform,box-shadow] duration-150 ease-out hover:scale-105 focus-visible:outline-none focus-visible:ring-0 focus-visible:shadow-[0_3px_8px_rgba(0,122,61,0.35),0_0_0_4px_rgba(0,185,86,0.22)] disabled:pointer-events-none"
        />
      ))}
    </SliderPrimitive.Root>
  );
});
Slider.displayName = SliderPrimitive.Root.displayName;
