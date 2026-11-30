/// <reference types="vite/client" />

/**
 * Переменные окружения сборки (Vite).
 *
 * Режим данных выбирается наличием обеих переменных Supabase:
 *  - VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY → production-режим Supabase;
 *  - иначе → локальный REST API (../server). См. `src/api/config.ts`.
 */
interface ImportMetaEnv {
  /** URL проекта Supabase, например https://abcdefghijkl.supabase.co. */
  readonly VITE_SUPABASE_URL?: string;
  /** Публичный anon-ключ Supabase (защита данных — на RLS). */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Email админа в Supabase Auth; в UI вводится только пароль. */
  readonly VITE_ADMIN_EMAIL?: string;
  /** База приложения: '/SIM/' на GitHub Pages, '/' локально (задаётся только при сборке). */
  readonly VITE_BASE_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
