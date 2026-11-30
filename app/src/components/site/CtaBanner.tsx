import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Reveal } from '@/components/site/motion';
import { cn } from '@/lib/utils';

interface CtaLink {
  to: string;
  label: string;
}

interface CtaBannerProps {
  title: string;
  description: string;
  primary: CtaLink;
  secondary?: CtaLink;
  className?: string;
}

/** Финальный призыв к действию: контрастная зелёная плашка. */
export function CtaBanner({ title, description, primary, secondary, className }: CtaBannerProps) {
  return (
    <Reveal className={className}>
      <div className="relative isolate overflow-hidden rounded-card bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-6 text-white shadow-lift sm:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 size-72 rounded-full bg-brand-300/20 blur-3xl"
        />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-balance text-xl font-extrabold tracking-tight sm:text-2xl">
              {title}
            </h2>
            <p className="mt-2 text-pretty text-sm leading-relaxed text-brand-50/90 sm:text-base">
              {description}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link
              to={primary.to}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'bg-white text-brand-800 hover:bg-brand-50',
              )}
            >
              {primary.label}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            {secondary ? (
              <Link
                to={secondary.to}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white',
                )}
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
