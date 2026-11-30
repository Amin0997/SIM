import { apiSlice } from '@/api/apiSlice';
import type { RootState } from '@/app/store';
import type { PhoneNumber } from '@/types';

/**
 * Селекторы каталога номеров поверх кэша RTK Query (сервер — источник истины).
 *
 * Важно: селекторы читают данные активного запроса `getNumbers({ active: true })`,
 * а если его кэш ещё пуст — общий список админки `getNumbers()`. Компоненты
 * витрины подписывают кэш через `useActiveNumbers()` (api/hooks.ts), который сам
 * досылает запрос; селекторы нужны для производных вычислений (корзина).
 */

const EMPTY: PhoneNumber[] = [];

/** Все номера (админка). */
export const selectNumbers = (state: RootState): PhoneNumber[] =>
  apiSlice.endpoints.getNumbers.select(undefined)(state).data ?? EMPTY;

/**
 * Активные номера витрины: приоритет у запроса `{ active: true }`, чтобы
 * витрина и корзина использовали ровно те позиции, что показывает сервер.
 */
export const selectActiveNumbers = (state: RootState): PhoneNumber[] => {
  const active = apiSlice.endpoints.getNumbers.select({ active: true })(state).data;
  if (active && active.length > 0) return active;
  const all = apiSlice.endpoints.getNumbers.select(undefined)(state).data;
  if (all) return all.filter((item) => item.active);
  return EMPTY;
};

export const selectNumberById = (state: RootState, id: string): PhoneNumber | undefined =>
  selectNumbers(state).find((item) => item.id === id);

export const selectNumbersCount = (state: RootState): number => selectNumbers(state).length;
