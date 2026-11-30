/**
 * Конфигурация окружения: режим данных, база приложения и админский email.
 *
 * Режим выбирается НА СБОРКЕ наличием обеих переменных Supabase:
 *  - `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` заданы → `'supabase'`
 *    (production: GitHub Pages + Supabase, REST-сервер не нужен);
 *  - иначе → `'rest'` (локальная разработка: `../server` через Vite-прокси).
 *
 * Всё остальное приложение не смотрит на env напрямую: только на этот модуль и
 * на `src/api/dataSource/`. Так режим переключается одной точкой.
 */

export type DataMode = 'rest' | 'supabase';

function envValue(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

const supabaseUrl = envValue(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = envValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

/** Заданы обе переменные — значит, сборка предназначена для Supabase. */
export const IS_SUPABASE_MODE = supabaseUrl !== '' && supabaseAnonKey !== '';

/** Выбранный режим данных. */
export const DATA_MODE: DataMode = IS_SUPABASE_MODE ? 'supabase' : 'rest';

export const SUPABASE_URL = supabaseUrl;
export const SUPABASE_ANON_KEY = supabaseAnonKey;

/**
 * Email админской учётной записи Supabase Auth. В интерфейсе админки вводится
 * только пароль, поэтому email задаётся переменной окружения.
 */
export const ADMIN_EMAIL = envValue(import.meta.env.VITE_ADMIN_EMAIL) || 'admin@megaton.local';

/**
 * База приложения из `vite.config.ts` (Vite подставляет её в BASE_URL).
 * На GitHub Pages это `/SIM/`, локально — `/`.
 */
export const APP_BASE_PATH = import.meta.env.BASE_URL || '/';

/**
 * basename для BrowserRouter: `/SIM` (без хвостового слэша) либо `/`.
 * React Router сам добавляет базовый префикс к ссылкам и сопоставляет пути.
 */
export const ROUTER_BASENAME =
  APP_BASE_PATH === '/' ? '/' : APP_BASE_PATH.replace(/\/+$/, '');

/**
 * Production-сборка без Supabase: витрине некуда ходить за данными (REST /api
 * на GitHub Pages отсутствует). Показываем понятную подсказку вместо «белого
 * экрана»; локальный `npm run build && npm run preview` тоже попадает сюда —
 * предупреждение можно закрыть.
 */
export const IS_CONFIG_MISSING = import.meta.env.PROD && !IS_SUPABASE_MODE;

/** Понятное сообщение о неконфигурированной production-сборке. */
export const CONFIG_MISSING_MESSAGE =
  'Сборка сделана без Supabase: VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY не заданы. ' +
  'Каталог и админка попробуют работать с REST /api. Для GitHub Pages задайте секреты ' +
  'репозитория и пересоберите сайт (см. app/README.md).';
