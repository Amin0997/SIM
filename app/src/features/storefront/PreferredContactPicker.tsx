import { useId } from 'react';
import { Check, Phone } from 'lucide-react';
import type { PreferredContact } from '@/types';
import { cn } from '@/lib/utils';

/** Подписи и иконки каналов связи. Значения — контракт с сервером (customer.preferredContact). */
const CONTACT_OPTIONS: readonly { value: PreferredContact; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'max', label: 'Max' },
  { value: 'call', label: 'Звонок' },
];

const ICON_CLASS = 'size-[18px] shrink-0';

/** Брендовая иконка WhatsApp (inline SVG, официальная «трубка в пузыре»). */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn(ICON_CLASS, className)} fill="currentColor" aria-hidden focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/** Брендовая иконка Telegram (inline SVG). */
function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn(ICON_CLASS, className)} fill="currentColor" aria-hidden focusable="false">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.211-.07-.06-.174-.04-.249-.024-.106.024-1.793 1.14-5.061 3.344-.48.328-.911.489-1.298.48-.427-.01-1.249-.241-1.86-.44-.75-.243-1.341-.371-1.288-.787.028-.217.327-.44.899-.669 3.497-1.523 5.828-2.527 6.994-3.012 3.33-1.382 4.023-1.622 4.473-1.63z" />
    </svg>
  );
}

/** Плашка MAX: узнаваемый градиентный квадрат с белой «M». */
function MaxIcon({ className }: { className?: string }) {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 24 24" className={cn(ICON_CLASS, className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F7CFF" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="7" fill={`url(#${gradientId})`} />
      <path
        d="M6.3 16.4V8.2c0-.45.55-.66.86-.32l3.14 3.5c.17.19.47.19.64 0l3.14-3.5c.31-.34.86-.13.86.32v8.2"
        fill="none"
        stroke="#fff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Иконка канала в брендовом цвете: узнаваемо и без внешних ассетов. */
function ContactIcon({ value }: { value: PreferredContact }) {
  switch (value) {
    case 'whatsapp':
      return <WhatsAppIcon className="text-[#25D366]" />;
    case 'telegram':
      return <TelegramIcon className="text-[#229ED9]" />;
    case 'max':
      return <MaxIcon />;
    default:
      return <Phone className="size-[17px] text-accent-dark" strokeWidth={2.3} aria-hidden />;
  }
}

interface PreferredContactPickerProps {
  name: string;
  value: PreferredContact;
  onChange: (value: PreferredContact) => void;
  onBlur?: () => void;
  className?: string;
}

/**
 * «Предпочитаемый способ связи» на оформлении заказа.
 * Нативная радиогруппа: работает Tab + стрелки, скринридеры читают роль/состояние;
 * внешний вид — pill-чипы с брендовыми иконками и зелёным выделением выбора.
 * Значение уходит в заказ как `customer.preferredContact`.
 */
export function PreferredContactPicker({
  name,
  value,
  onChange,
  onBlur,
  className,
}: PreferredContactPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Предпочитаемый способ связи"
      className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', className)}
    >
      {CONTACT_OPTIONS.map((option) => {
        const id = `${name}-${option.value}`;
        const checked = value === option.value;
        return (
          <label
            key={option.value}
            htmlFor={id}
            data-checked={checked || undefined}
            className={cn(
              'group/contact relative flex min-h-[48px] cursor-pointer select-none items-center gap-2.5 rounded-pill border-2 border-line-strong bg-surface px-3 py-2 text-[15px] font-bold text-ink-soft shadow-none',
              'transition-[border-color,background-color,color,box-shadow] duration-200 ease-out',
              'hover:border-accent hover:text-ink',
              'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-secondary',
              'data-[checked]:border-accent data-[checked]:bg-accent-tint data-[checked]:text-accent-deeper',
            )}
          >
            <input
              id={id}
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              onBlur={onBlur}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-[11px] border-[1.5px] border-line bg-canvas-alt transition-colors duration-200',
                'group-data-[checked]/contact:border-accent-tint-border group-data-[checked]/contact:bg-surface',
              )}
            >
              <ContactIcon value={option.value} />
            </span>
            <span className="min-w-0 truncate">{option.label}</span>
            <Check
              className={cn(
                'ml-auto hidden size-4 shrink-0 text-accent-deeper transition-opacity duration-150 sm:block',
                checked ? 'opacity-100' : 'opacity-0',
              )}
              strokeWidth={3}
              aria-hidden
            />
          </label>
        );
      })}
    </div>
  );
}
