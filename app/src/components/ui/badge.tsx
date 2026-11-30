import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Бейджи старого сайта: pill, тонкая рамка 1.5px, 13.5px/750.
 * `default` — тёмная плашка, `mint` — светло-зелёная, `secondary` — фиолетовая,
 * `discount` — зелёный «стикер» для скидки.
 */
export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-pill border-[1.5px] px-3 py-[5px] text-[13.5px] font-bold leading-tight whitespace-nowrap [&_svg]:size-[15px] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-ink bg-ink text-mint-ink [&_svg]:text-brand-300',
        primary: 'border-ink bg-ink text-mint-ink [&_svg]:text-brand-300',
        solid: 'border-ink bg-ink text-mint-ink [&_svg]:text-brand-300',
        secondary: 'border-accent-tint-border bg-accent-tint text-accent-deeper [&_svg]:text-accent-deeper',
        mint: 'border-accent-tint-border bg-accent-tint text-accent-deeper [&_svg]:text-accent-deeper',
        outline: 'border-line-strong bg-surface text-ink-soft [&_svg]:text-accent-dark',
        ghost: 'border-line-strong bg-surface text-ink-soft [&_svg]:text-accent-dark',
        muted: 'border-line bg-surface-2 text-ink-muted',
        discount: 'border-accent-deeper bg-accent-deeper text-white shadow-[0_6px_12px_-6px_rgba(0,122,61,0.8)]',
        danger: 'border-bad bg-bad-tint text-bad',
        bad: 'border-bad bg-bad-tint text-bad',
      },
      size: {
        sm: 'border-[1.5px] px-2 py-[3px] text-[11.5px]',
        md: '',
        lg: 'px-3.5 py-1.5 text-sm',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'md',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
