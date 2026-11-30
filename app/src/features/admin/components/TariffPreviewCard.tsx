import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { FORMAT_LABELS, formatPrice } from '@/lib/utils';
import type { TariffFormValues } from '@/features/admin/schemas';

interface TariffPreviewCardProps {
  values: TariffFormValues;
  title?: string;
}

function describeAmount(value: number | 'Безлимит', unit: string): string {
  return value === 'Безлимит' ? 'Безлимит' : `${value} ${unit}`;
}

/** Живое превью карточки тарифа — как на витрине. */
export function TariffPreviewCard({ values, title = 'Как на витрине' }: TariffPreviewCardProps) {
  const price = Number.isFinite(values.price) ? Math.max(0, Math.round(values.price)) : 0;
  const oldPrice = /^\d+$/.test(values.oldPrice.trim()) ? Number(values.oldPrice) : null;
  const packages = values.packages.map((pkg) => ({
    id: pkg.id,
    title: pkg.title.trim() || 'Без названия',
    internet: pkg.internetUnlimited ? ('Безлимит' as const) : Math.max(0, Math.round(pkg.internetGb)),
    minutes: pkg.minutesUnlimited ? ('Безлимит' as const) : Math.max(0, Math.round(pkg.minutes)),
    socialUnlimited: pkg.socialUnlimited,
    priceAddon: pkg.priceAddon > 0 ? Math.round(pkg.priceAddon) : null,
  }));

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-brand-50/60 px-4 py-2.5">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-800">{title}</p>
        <div className="flex items-center gap-1.5">
          {values.popular ? <Badge variant="default">Хит</Badge> : null}
          <Badge variant={values.active ? 'secondary' : 'muted'}>
            {values.active ? 'Активен' : 'Скрыт'}
          </Badge>
        </div>
      </div>
      <div className="p-4">
        <p className="text-lg font-extrabold tracking-tight text-ink">
          {values.name.trim() || 'Название тарифа'}
        </p>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
            {formatPrice(price)}
          </span>
          <span className="text-xs font-medium text-ink-muted">/ мес</span>
          {oldPrice !== null && oldPrice > price ? (
            <span className="text-sm font-medium text-ink-muted line-through tabular-nums">
              {formatPrice(oldPrice)}
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.formats.length > 0 ? (
            values.formats.map((format) => (
              <Badge key={format} variant="outline">
                {FORMAT_LABELS[format]}
              </Badge>
            ))
          ) : (
            <Badge variant="danger">Формат не выбран</Badge>
          )}
        </div>

        {values.description.trim() ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
            {values.description.trim()}
          </p>
        ) : null}

        <ul className="mt-3 space-y-2">
          {packages.map((pkg) => (
            <li key={pkg.id} className="rounded-xl border border-line bg-canvas/60 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">{pkg.title}</p>
                {pkg.priceAddon ? (
                  <span className="text-xs font-semibold text-brand-700 tabular-nums">
                    +{formatPrice(pkg.priceAddon)}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                {describeAmount(pkg.internet, 'ГБ')} · {describeAmount(pkg.minutes, 'мин')}
                {pkg.socialUnlimited ? ' · соцсети безлимит' : ''}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
