import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { SEED_NUMBERS } from '@/data/seed-numbers';
import type { NumberCategory, PhoneNumber } from '@/types';
import type { RootState } from '@/app/store';

export interface NumbersState {
  items: PhoneNumber[];
}

const initialState: NumbersState = {
  items: SEED_NUMBERS,
};

export const numbersSlice = createSlice({
  name: 'numbers',
  initialState,
  reducers: {
    addNumber(state, action: PayloadAction<PhoneNumber>) {
      state.items.unshift(action.payload);
    },
    updateNumber(
      state,
      action: PayloadAction<{ id: string; changes: Partial<Omit<PhoneNumber, 'id'>> }>,
    ) {
      const { id, changes } = action.payload;
      const index = state.items.findIndex((item) => item.id === id);
      if (index === -1) return;
      const current = state.items[index];
      if (!current) return;
      state.items[index] = { ...current, ...changes, id: current.id };
    },
    removeNumber(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    toggleNumberActive(state, action: PayloadAction<string>) {
      const item = state.items.find((number) => number.id === action.payload);
      if (item) item.active = !item.active;
    },
    setNumbers(state, action: PayloadAction<PhoneNumber[]>) {
      state.items = action.payload;
    },
  },
});

export const {
  addNumber,
  updateNumber,
  removeNumber,
  toggleNumberActive,
  setNumbers,
} = numbersSlice.actions;

export const numbersReducer = numbersSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectNumbers = (state: RootState): PhoneNumber[] => state.numbers.items;

export const selectActiveNumbers = (state: RootState): PhoneNumber[] =>
  state.numbers.items.filter((item) => item.active);

export const selectNumberById = (state: RootState, id: string): PhoneNumber | undefined =>
  state.numbers.items.find((item) => item.id === id);

export const selectNumbersByCategory = (
  state: RootState,
  category: NumberCategory | 'all',
): PhoneNumber[] => {
  const active = selectActiveNumbers(state);
  return category === 'all' ? active : active.filter((item) => item.category === category);
};

export const selectNumbersCount = (state: RootState): number => state.numbers.items.length;

export const selectNumbersByFormat = (
  state: RootState,
  format: PhoneNumber['format'] | 'all',
): PhoneNumber[] => {
  const active = selectActiveNumbers(state);
  return format === 'all' ? active : active.filter((item) => item.format === format);
};
