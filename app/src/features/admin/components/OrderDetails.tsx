import {
  CalendarCheck,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  type LucideIcon,
} from 'lucide-react';
import type { ApiOrder } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { DELIVERY_LABELS } from '@/features/storefront/constants';
import { PREFERRED_CONTACT_LABELS } from '@/features/admin/constants';
import type { OrderLine } from '@/features/admin/orderItems';
import { formatDateTime, formatPrice } from '@/lib/utils';
import type { PreferredContact } from '@/types';

const CONTACT_ICONS: Record<PreferredContact, LucideIcon> = {
  whatsapp: MessageCircle,
  telegram: Send,
  max: MessageSquare,
  call: Phone,
};

interface OrderDetailsProps {
  order: ApiOrder;
  lines: OrderLine[];
  compact?: boolean;
}

/**
 * Раскрытые детали заказа: состав, покупатель, получение и способ связи.
 * Общий для страницы «Заказы» и «Истории», чтобы обе выглядели одинаково.
 */
export function OrderDetails({ order, lines, compact = false }: OrderDetailsProps) {
  const preferredContact = order.customer.preferredContact ?? 'call';
  const ContactIcon = CONTACT_ICONS[preferredContact];

  return (
    <div className={compact ? 'space-y-3' : 'grid gap-4 lg:grid-cols-[1.2fr_1fr]'}>
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Состав заказа</p>
        <ul className="space-y-1.5">
          {lines.map((line) => (
            <li
              key={line.key}
              className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{line.title}</span>
                <span className="block text-xs text-ink-muted">
                  {line.subtitle} · {line.qty} шт.
                </span>
              </span>
              <span className="shrink-0 font-semibold text-ink tabular-nums">
                {formatPrice(line.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs font-semibold text-ink-soft">
          Итого: <span className="tabular-nums">{formatPrice(order.total)}</span>
        </p>
      </div>
      <div className="space-y-2 text-sm">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
          Покупатель и получение
        </p>
        <p className="font-semibold text-ink">{order.customer.name || 'Без имени'}</p>
        <p className="flex items-center gap-2 text-ink-soft">
          <Phone className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.phone || '—'}
        </p>
        <p className="flex items-center gap-2 break-all text-ink-soft">
          <Mail className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.email || '—'}
        </p>
        <p className="flex items-center gap-2 text-ink-soft">
          <MapPin className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          {order.customer.city || 'Город не указан'} · {DELIVERY_LABELS[order.customer.delivery]}
        </p>
        <p className="flex items-center gap-2 text-ink-soft">
          <ContactIcon className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          Связь: {PREFERRED_CONTACT_LABELS[preferredContact]}
        </p>
        {order.status === 'completed' && order.completedAt ? (
          <p className="flex items-center gap-2 text-ink-soft">
            <CalendarCheck className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
            Завершён {formatDateTime(order.completedAt)}
          </p>
        ) : null}
        <p className="pt-1 font-mono text-[11px] text-ink-muted">ID: {order.id}</p>
        {order.status === 'completed' ? (
          <Badge variant="mint" className="mt-1">
            Завершён
          </Badge>
        ) : null}
      </div>
    </div>
  );
}
