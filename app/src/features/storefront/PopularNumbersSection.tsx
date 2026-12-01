import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { PhoneNumber } from '@/types';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Section, SectionHeading } from '@/components/site/Section';
import { StaggerList } from '@/components/site/motion';
import { useActiveNumbers } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { NumberCard } from './NumberCard';
import { NumberDetailSheet } from './NumberDetailSheet';

/** Сколько популярных номеров показываем на главной. */
const MAX_POPULAR = 8;

/**
 * Блок «Популярные номера этой недели» на главной: до 8 активных номеров с
 * меткой `popular` в порядке каталога. Если популярных нет — блок не рендерится.
 */
export function PopularNumbersSection() {
  const { items, isLoading } = useActiveNumbers();
  const [selected, setSelected] = useState<PhoneNumber | null>(null);

  const popular = items
    .filter((number) => number.active && number.popular)
    .slice(0, MAX_POPULAR);

  // Пока данных нет — секция не должна «мигать» пустой рамкой на главной.
  if (!isLoading && popular.length === 0) return null;

  return (
    <>
      <Section className="border-y border-line bg-canvas">
        <SectionHeading
          eyebrow="Выбор недели"
          title="Популярные номера этой недели"
          description="Номера, которые чаще всего выбирают покупатели на этой неделе. Добавьте в корзину сразу — тариф подключите следующим шагом или позже."
          action={
            <Link to="/numbers" className={cn(buttonVariants({ variant: 'ghost' }))}>
              Смотреть все номера
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />

        {isLoading ? (
          <div
            className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            aria-busy="true"
            aria-label="Загрузка популярных номеров"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-[190px] w-full rounded-[18px]" />
            ))}
          </div>
        ) : (
          <StaggerList className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((number) => (
              <NumberCard
                key={number.id}
                number={number}
                onDetails={(value) => setSelected(value)}
              />
            ))}
          </StaggerList>
        )}
      </Section>

      <NumberDetailSheet
        number={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}
