import * as React from 'react';
import { cn } from '@/lib/utils';

interface SeparatorProps extends React.ComponentProps<'div'> {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
}

/**
 * Разделитель. Пакет @radix-ui/react-separator в проекте не установлен,
 * поэтому реализован на div с корректными ARIA-ролями.
 * `dashed` — пунктирная линия, как в старой теме (между ценой и кнопками).
 */
export const Separator = ({
  className,
  orientation = 'horizontal',
  decorative = true,
  ...props
}: SeparatorProps) => (
  <div
    role={decorative ? 'none' : 'separator'}
    aria-orientation={decorative ? undefined : orientation}
    className={cn(
      'shrink-0 bg-line',
      orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
      className,
    )}
    {...props}
  />
);
Separator.displayName = 'Separator';
