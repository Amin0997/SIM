import type { CartState } from '@/features/cart/cartSlice';
import type { CartItem } from '@/types';
import { readStorage, writeStorage } from '@/lib/storage';

/**
 * Клиентское состояние, которое переживает перезагрузку.
 *
 * Каталог номеров/тарифов и заказы живут на сервере (server/data/db.json),
 * сессия админа — в подписанном токене (`megaton:token`). В localStorage
 * остаётся только корзина: она клиентская и нужна, чтобы не потерять выбор
 * при переходе по страницам/обновлении.
 */

export const CART_STORAGE_KEY = 'megaton:cart';

/** Версия схемы корзины. */
export const CART_STORAGE_VERSION = 1;

interface CartEnvelope {
  version: number;
  items: CartItem[];
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    (item.kind === 'number' || item.kind === 'tariff') &&
    typeof item.id === 'string' &&
    item.id !== '' &&
    typeof item.qty === 'number' &&
    Number.isFinite(item.qty) &&
    item.qty > 0
  );
}

/** Читает корзину из localStorage. Битые данные/старая версия → пустая корзина. */
export function readCartStorage(): CartState {
  const envelope = readStorage<unknown>(CART_STORAGE_KEY);
  if (typeof envelope !== 'object' || envelope === null) return { items: [] };
  const { version, items } = envelope as Partial<CartEnvelope>;
  if (version !== CART_STORAGE_VERSION || !Array.isArray(items)) return { items: [] };
  return { items: items.filter(isCartItem).slice(0, 50) };
}

export function saveCartStorage(state: CartState): void {
  const envelope: CartEnvelope = {
    version: CART_STORAGE_VERSION,
    items: state.items,
  };
  writeStorage(CART_STORAGE_KEY, envelope);
}

/**
 * Очищает ключ старого демо-персиста `megaton:v1` (там лежали номера, тарифы,
 * заказы и пароль). Данные переехали на сервер — старый ключ не нужен и больше
 * не читается, но подчищаем его, чтобы он не занимал место.
 */
export function dropLegacyPersistedState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('megaton:v1');
  } catch {
    // Приватный режим — нечего чистить.
  }
}
