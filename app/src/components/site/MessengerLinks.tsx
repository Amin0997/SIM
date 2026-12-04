import type { JSX } from 'react';
import { MESSENGERS, type MessengerLink } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Inline-логотип Max: белая «M»-лента. Плашка/фон кнопки — фирменный градиент. */
function MaxIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[19px]"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      <path d="M5 18V7.2l7 6 7-6V18" />
    </svg>
  );
}

/** Логотип VK (simple-icons, path официального знака). */
function VkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[19px]" fill="currentColor" aria-hidden focusable="false">
      <path d="M9.489.004l.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009zM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92z" />
    </svg>
  );
}

/** Бумажный самолётик Telegram. */
function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[19px]" fill="currentColor" aria-hidden focusable="false">
      <path d="M21.94 2.23a1.5 1.5 0 0 0-1.54-.2L1.7 9.7c-1.3.53-1.28 1.38.1 1.8l4.83 1.5 11.2-7.06c.53-.33 1.02-.15.62.2l-9.06 8.5-.35 4.62c.5 0 .72-.2.99-.46l2.36-2.28 4.86 3.58c.9.5 1.54.24 1.78-.83l3.2-15.1a1.5 1.5 0 0 0-.29-1.23z" />
    </svg>
  );
}

/** Логотип WhatsApp (inline SVG, «трубка в пузыре»). */
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[19px]" fill="currentColor" aria-hidden focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

export const MESSENGER_ICONS: Record<MessengerLink['id'], () => JSX.Element> = {
  whatsapp: WhatsAppIcon,
  max: MaxIcon,
  vk: VkIcon,
  telegram: TelegramIcon,
};

/** Фирменный фон мессенджера: WhatsApp — зелёный, Max — градиент, VK и Telegram — брендовые цвета. */
export const MESSENGER_BRAND_BG: Record<MessengerLink['id'], string> = {
  whatsapp: 'bg-[#25D366]',
  max: 'bg-[linear-gradient(140deg,#4E6BFF,#8B5CF6)]',
  vk: 'bg-[#0077FF]',
  telegram: 'bg-[#229ED9]',
};

/**
 * Блок «Мессенджеры для связи» для футера: круглые retro-кнопки 42px,
 * фирменные hover-цвета, ссылки открываются в новой вкладке.
 */
export function MessengerLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Мессенджеры для связи" className={cn(className)}>
      <h3 className="mb-3 text-[15px] font-extrabold uppercase tracking-[0.08em] !text-footer-dim">
        Мессенджеры для связи
      </h3>
      <ul className="flex flex-wrap items-center gap-2.5">
        {MESSENGERS.map((messenger) => {
          const Icon = MESSENGER_ICONS[messenger.id];
          return (
            <li key={messenger.id}>
              <a
                href={messenger.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={messenger.ariaLabel}
                title={messenger.ariaLabel}
                className={cn(
                  'grid size-[42px] place-items-center rounded-full border-2 border-white/25 text-white',
                  'shadow-[0_6px_14px_-8px_rgba(0,0,0,0.9)] transition-[transform,filter,box-shadow] duration-200 ease-out',
                  'hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_9px_20px_-9px_rgba(0,0,0,0.95)]',
                  'active:translate-y-0 active:scale-95 motion-reduce:transform-none',
                  MESSENGER_BRAND_BG[messenger.id],
                )}
              >
                <Icon />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
