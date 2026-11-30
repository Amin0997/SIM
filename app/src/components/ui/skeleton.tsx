import * as React from 'react';
import { cn } from '@/lib/utils';

/** Скелетон под «старый» визуал: мягкие светло-зелёные плашки с большой скруглённостью. */
export function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-brand-100/80 motion-reduce:animate-none', className)}
      {...props}
    />
  );
}
