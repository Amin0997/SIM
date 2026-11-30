import type { AppDispatch } from '@/app/store';
import { SEED_NUMBERS } from '@/data/seed-numbers';
import { SEED_TARIFFS } from '@/data/seed-tariffs';
import { setNumbers } from '@/features/numbers/numbersSlice';
import { setTariffs } from '@/features/tariffs/tariffsSlice';
import { clearOrders } from '@/features/orders/ordersSlice';
import { removeStorage, STORAGE_KEY } from '@/lib/storage';

/**
 * Сброс демо-данных: каталог номеров и тарифы возвращаются к сидам,
 * заказы удаляются, persisted-состояние в localStorage стирается.
 * Стор после сброса снова заполнит 'megaton:v1' уже сидовым состоянием.
 */
export function resetDemoData(dispatch: AppDispatch): void {
  dispatch(setNumbers(SEED_NUMBERS));
  dispatch(setTariffs(SEED_TARIFFS));
  dispatch(clearOrders());
  removeStorage(STORAGE_KEY);
}
