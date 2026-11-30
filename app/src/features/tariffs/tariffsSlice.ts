import { apiSlice } from '@/api/apiSlice';
import type { RootState } from '@/app/store';
import type { Tariff } from '@/types';

/**
 * Селекторы каталога тарифов поверх кэша RTK Query (сервер — источник истины).
 * Витрина подписывает кэш через `useActiveTariffs()`; селекторы читают данные
 * того же запроса (или общего списка админки как запасной вариант).
 */

const EMPTY: Tariff[] = [];

/** Все тарифы (админка). */
export const selectTariffs = (state: RootState): Tariff[] =>
  apiSlice.endpoints.getTariffs.select(undefined)(state).data ?? EMPTY;

/** Активные тарифы витрины: приоритет у запроса `{ active: true }`. */
export const selectActiveTariffs = (state: RootState): Tariff[] => {
  const active = apiSlice.endpoints.getTariffs.select({ active: true })(state).data;
  if (active && active.length > 0) return active;
  const all = apiSlice.endpoints.getTariffs.select(undefined)(state).data;
  if (all) return all.filter((item) => item.active);
  return EMPTY;
};

export const selectTariffById = (state: RootState, id: string): Tariff | undefined =>
  selectTariffs(state).find((item) => item.id === id);

/** Тарифы с бейджем «хит» (подборка для главной, не сортировка). */
export const selectPopularTariffs = (state: RootState): Tariff[] =>
  selectActiveTariffs(state).filter((item) => item.popular);

export const selectTariffsCount = (state: RootState): number => selectTariffs(state).length;
