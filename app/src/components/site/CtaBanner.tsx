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

/**
 * Финальный призыв к действию — «cta-inline» старого сайта:
 * зелёный градиент с радиальным блик, радиус 32px, светлая primary-кнопка.
 */
export function CtaBanner({ title, description, primary, secondary, className }: CtaBannerProps) {
  return (
    <Reveal className={className}>
      <div className="bg-cta-green relative isolate overflow-hidden rounded-xl px-[clamp(22px,3vw,40px)] py-[clamp(22px,3vw,34px)] text-mint-ink shadow-deep">
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <div className="min-w-0">
            <h2 className="max-w-[26ch] text-[clamp(24px,2.8vw,34px)] font-extrabold leading-[1.12] tracking-tight text-mint-ink">
              {title}
            </h2>
            <p className="mt-2 max-w-[58ch] text-pretty text-base leading-relaxed text-[#DFF8E9]">
              {description}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 md:w-auto md:shrink-0">
            <Link
              to={primary.to}
              className={cn(
                buttonVariants({ size: 'lg' }),
                'flex-1 basis-[150px] md:flex-none',
                'bg-mint-ink text-accent-deeper shadow-[0_5px_0_rgba(5,60,32,0.55),0_14px_24px_-14px_rgba(0,0,0,0.35)]',
                'hover:bg-white hover:shadow-[0_7px_0_rgba(5,60,32,0.55),0_20px_28px_-14px_rgba(0,0,0,0.35)]',
                'active:shadow-[0_1px_0_rgba(5,60,32,0.55)]',
                '[--btn-under:rgba(5,60,32,0.55)]',
              )}
            >
              {primary.label}
              <ArrowRight className="size-[18px]" aria-hidden />
            </Link>
            {secondary ? (
              <Link
                to={secondary.to}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'lg' }),
                  'flex-1 basis-[150px] md:flex-none',
                  'border-2 border-mint-ink/60 bg-[rgba(6,32,18,0.28)] text-mint-ink',
                  '[--btn-under:rgba(4,24,14,0.5)]',
                  'hover:bg-[rgba(6,32,18,0.4)] hover:border-mint-ink/80 hover:text-white',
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
