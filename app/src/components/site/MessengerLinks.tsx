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

const ICONS: Record<MessengerLink['id'], () => JSX.Element> = {
  max: MaxIcon,
  vk: VkIcon,
  telegram: TelegramIcon,
};

/** Фирменный фон мессенджера: Max — сине-фиолетовый градиент, VK и Telegram — брендовые цвета. */
const BRAND_BG: Record<MessengerLink['id'], string> = {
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
          const Icon = ICONS[messenger.id];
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
                  BRAND_BG[messenger.id],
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
