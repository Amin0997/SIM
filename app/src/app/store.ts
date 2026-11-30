import { combineReducers, configureStore, type Middleware } from '@reduxjs/toolkit';
import { toast } from 'sonner';
import { apiSlice } from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import { cartReducer, type CartState } from '@/features/cart/cartSlice';
import { sessionCleared, sessionReducer } from '@/features/session/sessionSlice';
import { uiReducer } from '@/features/ui/uiSlice';
import { readCartStorage, saveCartStorage } from '@/app/persistence';

/**
 * Корневой редьюсер MegaTon.
 *
 * Каталог (номера/тарифы) и заказы живут на сервере — их кэш держит RTK Query
 * (`api.reducer`). В обычных слайсах остаётся клиентское состояние: корзина,
 * сессия (проекция токена) и UI.
 */
const reducer = combineReducers({
  [apiSlice.reducerPath]: apiSlice.reducer,
  cart: cartReducer,
  session: sessionReducer,
  ui: uiReducer,
});

/** Тип корневого состояния — отдельно от store, чтобы не было циклических ссылок. */
export type RootState = ReturnType<typeof reducer>;

/**
 * После 401 от API разлогиниваем админку: токен истёк, отозван сменой пароля
 * или невалиден. Логин с неверным паролем — тоже 401, но там сессия ни при чём.
 */
const sessionExpiryMiddleware: Middleware<object, RootState> = (store) => (next) => (action) => {
  const result = next(action);
  const typed = action as { type?: string; payload?: { status?: unknown } };

  if (!typed.type?.endsWith('/rejected') || typed.payload?.status !== 401) return result;
  if (typed.type.includes('login')) return result;

  const { session } = store.getState();
  if (session.status === 'anonymous') return result;
  store.dispatch(sessionCleared('Сессия истекла — войдите в админ-панель заново'));
  toast.error('Сессия истекла', { description: 'Войдите в админ-панель заново' });
  return result;
};

/**
 * Корзина — единственные клиентские данные, которые переживают перезагрузку.
 * Старый общий ключ `megaton:v1` больше не используется.
 */
export const store = configureStore({
  reducer,
  preloadedState: {
    cart: readCartStorage(),
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware, sessionExpiryMiddleware),
});

// Сохраняем корзину при любом её изменении (по ссылке на слайс).
let lastCart: CartState = store.getState().cart;
store.subscribe(() => {
  const cart = store.getState().cart;
  if (cart === lastCart) return;
  lastCart = cart;
  saveCartStorage(cart);
});

export { queryErrorMessage };

export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;

export default store;
