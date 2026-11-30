/**
 * Хранение признака активной сессии администратора между перезагрузками.
 *
 * Режимы отличаются:
 *  - REST: подписанный Bearer-токен сервера в `localStorage['megaton:token']`
 *    (как было раньше — на этом построены восстановление сессии и e2e);
 *  - Supabase: саму сессию (access/refresh token) persит supabase-js
 *    (`persistSession: true`, собственный ключ `sb-<ref>-auth-token`), а здесь
 *    лежит только маркер `localStorage['megaton:supabase-session']`: он говорит
 *    стору, что при загрузке нужно восстановить сессию и проверить её через
 *    `me()` до показа админки.
 *
 * Токен как значение в UI/запросах Supabase-режима не используется: авторизацию
 * подставляет supabase-js. Маркер — это просто флаг «сессия была».
 */

import { readToken, writeToken } from '@/api/client';
import { IS_SUPABASE_MODE } from '@/api/config';

/** Ключ localStorage маркера Supabase-сессии. */
export const SUPABASE_SESSION_STORAGE_KEY = 'megaton:supabase-session';

/** Значение маркера (достаточно непустой строки). */
const SUPABASE_SESSION_MARKER = 'supabase';

function readSupabaseMarker(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(SUPABASE_SESSION_STORAGE_KEY);
    return value && value.trim() !== '' ? value : null;
  } catch {
    return null;
  }
}

function writeSupabaseMarker(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) window.localStorage.setItem(SUPABASE_SESSION_STORAGE_KEY, SUPABASE_SESSION_MARKER);
    else window.localStorage.removeItem(SUPABASE_SESSION_STORAGE_KEY);
  } catch {
    // Приватный режим/переполнение — сессия просто не переживёт перезагрузку.
  }
}

/**
 * Токен/маркер сохранённой сессии. Непустая строка = при загрузке надо
 * восстановить сессию (`status: 'restoring'`), иначе админка сразу покажет вход.
 */
export function readSessionToken(): string | null {
  return IS_SUPABASE_MODE ? readSupabaseMarker() : readToken();
}

/** Запомнить/стереть сессию. Для Supabase маркер — только флаг, значение не важно. */
export function writeSessionToken(token: string | null): void {
  if (IS_SUPABASE_MODE) {
    writeSupabaseMarker(Boolean(token));
    return;
  }
  writeToken(token);
}
