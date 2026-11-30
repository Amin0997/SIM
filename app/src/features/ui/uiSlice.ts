import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@/app/store';

/** Глобальное UI-состояние (не персистится). */
export interface UiState {
  isCartOpen: boolean;
}

const initialState: UiState = {
  isCartOpen: false,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openCart(state) {
      state.isCartOpen = true;
    },
    closeCart(state) {
      state.isCartOpen = false;
    },
    toggleCart(state) {
      state.isCartOpen = !state.isCartOpen;
    },
    setCartOpen(state, action: PayloadAction<boolean>) {
      state.isCartOpen = action.payload;
    },
  },
});

export const { openCart, closeCart, toggleCart, setCartOpen } = uiSlice.actions;

export const uiReducer = uiSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectIsCartOpen = (state: RootState): boolean => state.ui.isCartOpen;
