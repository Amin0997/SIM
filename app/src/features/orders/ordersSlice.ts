import { createSlice, type PayloadAction, nanoid } from '@reduxjs/toolkit';
import type { CartItem, CustomerInfo, Order } from '@/types';
import type { RootState } from '@/app/store';

export interface OrdersState {
  items: Order[];
}

const initialState: OrdersState = {
  items: [],
};

export interface CheckoutPayload {
  customer: CustomerInfo;
  items: CartItem[];
  total: number;
}

export const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    checkout: {
      reducer(state: OrdersState, action: PayloadAction<Order>) {
        state.items.unshift(action.payload);
      },
      prepare({ customer, items, total }: CheckoutPayload) {
        const order: Order = {
          id: `order-${nanoid(8)}`,
          createdAt: new Date().toISOString(),
          items,
          total,
          customer,
        };
        return { payload: order };
      },
    },
    removeOrder(state, action: PayloadAction<string>) {
      state.items = state.items.filter((order) => order.id !== action.payload);
    },
    clearOrders(state) {
      state.items = [];
    },
    setOrders(state, action: PayloadAction<Order[]>) {
      state.items = action.payload;
    },
  },
});

export const { checkout, removeOrder, clearOrders, setOrders } = ordersSlice.actions;

export const ordersReducer = ordersSlice.reducer;

export type CheckoutActionCreator = typeof checkout;

/* ------------------------------- selectors ------------------------------- */

export const selectOrders = (state: RootState): Order[] => state.orders.items;

export const selectOrderById = (state: RootState, id: string): Order | undefined =>
  state.orders.items.find((order) => order.id === id);

export const selectOrdersCount = (state: RootState): number => state.orders.items.length;
