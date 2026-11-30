import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { numbersReducer } from '@/features/numbers/numbersSlice';
import { tariffsReducer } from '@/features/tariffs/tariffsSlice';
import { cartReducer } from '@/features/cart/cartSlice';
import { ordersReducer } from '@/features/orders/ordersSlice';
import { sessionReducer } from '@/features/session/sessionSlice';
import { uiReducer } from '@/features/ui/uiSlice';
import { loadPersistedState, savePersistedState } from '@/app/persistence';

/**
 * Корневой редьюсер MegaTon.
 * Слайсы: numbers, tariffs, cart, orders, session, ui.
 */
export const rootReducer = combineReducers({
  numbers: numbersReducer,
  tariffs: tariffsReducer,
  cart: cartReducer,
  orders: ordersReducer,
  session: sessionReducer,
  ui: uiReducer,
});

export const store = configureStore({
  reducer: rootReducer,
  // Если в localStorage нет валидного состояния — стартуем с сидов.
  preloadedState: loadPersistedState(),
});

// Персистим доменные слайсы (ui не сохраняется: drawer не должен открываться сам).
function persist(): void {
  const state = store.getState();
  savePersistedState({
    numbers: state.numbers,
    tariffs: state.tariffs,
    cart: state.cart,
    orders: state.orders,
    session: state.session,
  });
}

// Сразу сохраняем стартовое состояние (сиды), чтобы localStorage был заполнен
// ещё до первого действия пользователя.
persist();
store.subscribe(persist);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;

export default store;
