import * as React from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Аккордеон-FAQ старого сайта: каждая карточка — белая плашка 1.5px,
 * справа зелёная круглая иконка «+», которая поворачивается в «×» при открытии.
 */
export const Accordion = AccordionPrimitive.Root;

export const AccordionItem = React.forwardRef<
  React.ComponentRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item
    ref={ref}
    className={cn(
      'overflow-hidden rounded-lg border-[1.5px] border-line bg-surface shadow-soft transition-colors duration-200',
      'data-[state=open]:border-line-strong data-[state=open]:bg-surface',
      className,
    )}
    {...props}
  />
));
AccordionItem.displayName = AccordionPrimitive.Item.displayName;

export const AccordionTrigger = React.forwardRef<
  React.ComponentRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        'group flex min-h-16 flex-1 items-center justify-between gap-4 px-4 py-4 text-left text-[17px] font-bold leading-snug text-ink transition-colors duration-160',
        'hover:text-accent-dark focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-secondary sm:px-5',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <span
        aria-hidden
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-pill bg-accent-tint text-accent-deeper transition-[background-color,transform] duration-200',
          'group-data-[state=open]:bg-accent group-data-[state=open]:text-mint-ink',
        )}
      >
        <Plus
          className="size-[18px] transition-transform duration-200 group-data-[state=open]:rotate-45"
          strokeWidth={2.6}
        />
      </span>
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
));
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName;

export const AccordionContent = React.forwardRef<
  React.ComponentRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className="overflow-hidden text-[16px] data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
    {...props}
  >
    <div className={cn('px-4 pb-5 pr-14 leading-relaxed text-ink-soft sm:px-5', className)}>
      {children}
    </div>
  </AccordionPrimitive.Content>
));
AccordionContent.displayName = AccordionPrimitive.Content.displayName;
