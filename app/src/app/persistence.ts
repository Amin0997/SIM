import { readStorage, STORAGE_KEY, writeStorage } from '@/lib/storage';
import type { CartState } from '@/features/cart/cartSlice';
import type { NumbersState } from '@/features/numbers/numbersSlice';
import type { OrdersState } from '@/features/orders/ordersSlice';
import type { SessionState } from '@/types';
import type { TariffsState } from '@/features/tariffs/tariffsSlice';

/** Версия схемы persisted-состояния. Меняем при несовместимых изменениях типов. */
export const PERSIST_VERSION = 1;

export interface PersistedSlices {
  numbers: NumbersState;
  tariffs: TariffsState;
  cart: CartState;
  orders: OrdersState;
  session: SessionState;
}

interface PersistedEnvelope {
  version: number;
  savedAt: string;
  state: PersistedSlices;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPersistedSlices(value: unknown): value is PersistedSlices {
  if (!isRecord(value)) return false;
  const numbers = value.numbers;
  const tariffs = value.tariffs;
  const cart = value.cart;
  const orders = value.orders;
  const session = value.session;
  return (
    isRecord(numbers) &&
    Array.isArray(numbers.items) &&
    isRecord(tariffs) &&
    Array.isArray(tariffs.items) &&
    isRecord(cart) &&
    Array.isArray(cart.items) &&
    isRecord(orders) &&
    Array.isArray(orders.items) &&
    isRecord(session) &&
    typeof session.isAuthenticated === 'boolean' &&
    typeof session.password === 'string'
  );
}

/**
 * Читает состояние из localStorage.
 * Возвращает undefined при отсутствии/битых данных/несовместимой версии —
 * в этом случае стор стартует с сидов.
 */
export function loadPersistedState(): Partial<PersistedSlices> | undefined {
  const envelope = readStorage<unknown>(STORAGE_KEY);
  if (!isRecord(envelope)) return undefined;
  if (envelope.version !== PERSIST_VERSION) return undefined;
  if (!isPersistedSlices(envelope.state)) return undefined;
  return envelope.state;
}

export function savePersistedState(state: PersistedSlices): void {
  const envelope: PersistedEnvelope = {
    version: PERSIST_VERSION,
    savedAt: new Date().toISOString(),
    state,
  };
  writeStorage(STORAGE_KEY, envelope);
}
