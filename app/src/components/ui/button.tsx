import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Кнопки старого сайта: pill-радиус, «объёмная» нижняя тень, подъём на hover
 * и опускание на active. Высота: sm 44px, md 48px, lg 56px. У disabled тени нет.
 */
export const buttonVariants = cva(
  [
    'retro-btn select-none [&_svg]:shrink-0',
    'focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-secondary',
  ],
  {
    variants: {
      variant: {
        default: 'retro-btn',
        primary: 'retro-btn',
        secondary: 'retro-btn retro-btn-secondary',
        ghost: 'retro-btn retro-btn-ghost',
        outline: 'retro-btn retro-btn-ghost',
        light: 'retro-btn retro-btn-light',
        danger: 'retro-btn retro-btn-danger',
        link: 'link-btn',
      },
      size: {
        sm: 'retro-btn-sm text-[15.5px] [&_svg]:size-4',
        md: '[&_svg]:size-[18px]',
        lg: 'retro-btn-lg [&_svg]:size-5',
        icon: 'size-12 min-h-12 min-w-12 rounded-pill p-0 [&_svg]:size-5',
      },
      block: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
