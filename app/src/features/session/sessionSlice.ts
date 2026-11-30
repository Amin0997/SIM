import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_ADMIN_PASSWORD } from '@/lib/constants';
import type { SessionState } from '@/types';
import type { RootState } from '@/app/store';

/**
 * Демо-сессия администратора.
 * Пароль хранится в состоянии (и персистится в localStorage) — это учебный проект,
 * реальной аутентификации здесь нет.
 */
const initialState: SessionState = {
  isAuthenticated: false,
  password: DEFAULT_ADMIN_PASSWORD,
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    /** Успешный вход, если пароль совпал с сохранённым. */
    login(state, action: PayloadAction<string>) {
      state.isAuthenticated = action.payload === state.password;
    },
    logout(state) {
      state.isAuthenticated = false;
    },
    /** Смена демо-пароля (для будущей админки). */
    setAdminPassword(state, action: PayloadAction<string>) {
      const next = action.payload.trim();
      if (!next) return;
      state.password = next;
      state.isAuthenticated = false;
    },
  },
});

export const { login, logout, setAdminPassword } = sessionSlice.actions;

export const sessionReducer = sessionSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectIsAuthenticated = (state: RootState): boolean =>
  state.session.isAuthenticated;

export const selectAdminPassword = (state: RootState): string => state.session.password;
