import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { readSessionToken, writeSessionToken } from '@/api/session';
import type { RootState } from '@/app/store';

/**
 * Сессия администратора.
 *
 * Источник истины зависит от режима (см. `api/session.ts`):
 *  - REST — подписанный токен сервера в localStorage (`megaton:token`), каждый
 *    запрос админки идёт с `Authorization: Bearer`;
 *  - Supabase — сессия Supabase Auth (её persит supabase-js), а здесь хранится
 *    только маркер, чтобы после перезагрузки показать «восстановление сессии».
 * Состояние — только проекция для UI (какое дерево рисовать, когда показывать
 * «восстановление сессии»).
 *
 *  - `'restoring'` — амнезия после перезагрузки: сессия есть, ждём me();
 *  - `'authenticated'` — сессия валидна;
 *  - `'anonymous'` — сессии нет.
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
  if (readSessionToken()) return 'restoring';
  return 'anonymous';
}

const initialState: SessionState = {
  status: initialStatus(),
  token: readSessionToken(),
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
      writeSessionToken(token);
      state.token = token;
      state.status = 'authenticated';
      state.expiresAt = expiresAt ?? null;
      state.notice = null;
    },
    /** Лог или истечение сессии: токен/маркер стирается. */
    sessionCleared(state, action: PayloadAction<string | undefined>) {
      writeSessionToken(null);
      state.token = null;
      state.status = 'anonymous';
      state.expiresAt = null;
      state.notice = action.payload ?? null;
    },
    /** Сессия есть, но ещё не проверяли её через me(). */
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
