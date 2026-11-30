import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { readToken, writeToken } from '@/api/client';
import type { RootState } from '@/app/store';

/**
 * Сессия администратора.
 *
 * Источник истины — подписанный токен на сервере: он лежит в localStorage под
 * ключом `megaton:token`, каждый запрос админки идёт с `Authorization: Bearer`.
 * Состояние — только проекция токена для UI (какое дерево рисовать, когда
 * показывать «восстановление сессии»).
 *
 *  - `'restoring'` — амнезия после перезагрузки: токен есть, ждём /api/auth/me;
 *  - `'authenticated'` — токен валиден;
 *  - `'anonymous'` — токена нет.
 */
export type SessionStatus = 'restoring' | 'authenticated' | 'anonymous';

export interface SessionState {
  status: SessionStatus;
  /** Токен из localStorage (только для отладки; запросы берут его напрямую). */
  token: string | null;
  /** ISO-строка окончания сессии, если сервер её сообщил. */
  expiresAt: string | null;
  /** Последняя причина разлогина — показываем баннером на экране входа. */
  notice: string | null;
}

function initialStatus(): SessionStatus {
  if (readToken()) return 'restoring';
  return 'anonymous';
}

const initialState: SessionState = {
  status: initialStatus(),
  token: readToken(),
  expiresAt: null,
  notice: null,
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    /** Успешный вход: сохраняем токен и запоминаем срок жизни. */
    sessionEstablished(
      state,
      action: PayloadAction<{ token: string; expiresAt?: string | null }>,
    ) {
      const { token, expiresAt } = action.payload;
      writeToken(token);
      state.token = token;
      state.status = 'authenticated';
      state.expiresAt = expiresAt ?? null;
      state.notice = null;
    },
    /** Лог или истечение сессии: токен стирается. */
    sessionCleared(state, action: PayloadAction<string | undefined>) {
      writeToken(null);
      state.token = null;
      state.status = 'anonymous';
      state.expiresAt = null;
      state.notice = action.payload ?? null;
    },
    /** Токен есть, но ещё не проверяли его через /api/auth/me. */
    sessionRestoring(state) {
      if (!state.token) return;
      state.status = 'restoring';
    },
    setNotice(state, action: PayloadAction<string | null>) {
      state.notice = action.payload;
    },
  },
});

export const { sessionEstablished, sessionCleared, sessionRestoring, setNotice } =
  sessionSlice.actions;

export const sessionReducer = sessionSlice.reducer;

/* ------------------------------- selectors ------------------------------- */

export const selectSessionStatus = (state: RootState): SessionStatus => state.session.status;

export const selectIsAuthenticated = (state: RootState): boolean =>
  state.session.status === 'authenticated';

export const selectSessionNotice = (state: RootState): string | null => state.session.notice;

export const selectSessionToken = (state: RootState): string | null => state.session.token;
