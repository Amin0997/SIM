import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { SEED_TARIFFS } from '@/data/seed-tariffs';
import type { Tariff } from '@/types';
import type { RootState } from '@/app/store';

export interface TariffsState {
  items: Tariff[];
}

const initialState: TariffsState = {
  items: SEED_TARIFFS,
};

export const tariffsSlice = createSlice({
  name: 'tariffs',
  initialState,
  reducers: {
    addTariff(state, action: PayloadAction<Tariff>) {
      state.items.unshift(action.payload);
    },
    updateTariff(
      state,
      action: PayloadAction<{ id: string; changes: Partial<Omit<Tariff, 'id'>> }>,
    ) {
      const { id, changes } = action.payload;
      const index = state.items.findIndex((item) => item.id === id);
      if (index === -1) return;
      const current = state.items[index];
      if (!current) return;
      state.items[index] = { ...current, ...changes, id: current.id };
    },
    removeTariff(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    toggleTariffActive(state, action: PayloadAction<string>) {
      const item = state.items.find((tariff) => tariff.id === action.payload);
      if (item) item.active = !item.active;
    },
    setTariffs(state, action: PayloadAction<Tariff[]>) {
      state.items = action.payload;
    },
  },
});

export const {
  addTariff,
  updateTariff,
  removeTariff,
  toggleTariffActive,
  setTariffs,
} = tariffsSlice.actions;

export const tariffsReducer = tariffsSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectTariffs = (state: RootState): Tariff[] => state.tariffs.items;

export const selectActiveTariffs = (state: RootState): Tariff[] =>
  state.tariffs.items.filter((item) => item.active);

export const selectTariffById = (state: RootState, id: string): Tariff | undefined =>
  state.tariffs.items.find((item) => item.id === id);

export const selectPopularTariffs = (state: RootState): Tariff[] =>
  selectActiveTariffs(state).filter((item) => item.popular);

export const selectTariffsCount = (state: RootState): number => state.tariffs.items.length;
