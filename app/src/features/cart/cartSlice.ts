import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, CartItemKind } from '@/types';
import type { RootState } from '@/app/store';
import { checkout } from '@/features/orders/ordersSlice';

export interface CartState {
  items: CartItem[];
}

const initialState: CartState = {
  items: [],
};

interface SetQtyPayload {
  kind: CartItemKind;
  id: string;
  qty: number;
}

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    /** Номер всегда в одном экземпляре: повторное добавление игнорируется. */
    addNumber(state, action: PayloadAction<string>) {
      const exists = state.items.some(
        (item) => item.kind === 'number' && item.id === action.payload,
      );
      if (!exists) state.items.push({ kind: 'number', id: action.payload, qty: 1 });
    },
    addTariff(state, action: PayloadAction<{ id: string; qty?: number }>) {
      const qty = Math.min(Math.max(action.payload.qty ?? 1, 1), 99);
      const existing = state.items.find(
        (item) => item.kind === 'tariff' && item.id === action.payload.id,
      );
      if (existing) {
        existing.qty = Math.min(existing.qty + qty, 99);
        return;
      }
      state.items.push({ kind: 'tariff', id: action.payload.id, qty });
    },
    remove(state, action: PayloadAction<{ kind: CartItemKind; id: string }>) {
      state.items = state.items.filter(
        (item) => !(item.kind === action.payload.kind && item.id === action.payload.id),
      );
    },
    setQty(state, action: PayloadAction<SetQtyPayload>) {
      const { kind, id, qty } = action.payload;
      const item = state.items.find((entry) => entry.kind === kind && entry.id === id);
      if (!item) return;
      item.qty = kind === 'number' ? 1 : Math.min(Math.max(Math.round(qty), 1), 99);
    },
    clear(state) {
      state.items = [];
    },
    setCartItems(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Оформление заказа очищает корзину (см. ordersSlice.checkout).
    builder.addCase(checkout, (state) => {
      state.items = [];
    });
  },
});

export const { addNumber, addTariff, remove, setQty, clear, setCartItems } = cartSlice.actions;

export const cartReducer = cartSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectCartItems = (state: RootState): CartItem[] => state.cart.items;

export const selectCartCount = (state: RootState): number =>
  state.cart.items.reduce((sum, item) => sum + item.qty, 0);

export const selectCartIsEmpty = (state: RootState): boolean => state.cart.items.length === 0;
