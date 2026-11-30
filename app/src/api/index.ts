/**
 * Публичный API слоя интеграции с бэкендом.
 *
 * `client.ts` — REST-транспорт (fetch + токен + ошибки) для локального сервера;
 * `dataSource/` — единый интерфейс данных с двумя реализациями (REST/Supabase);
 * `apiSlice.ts` — RTK Query (кэш, теги, хуки), ходит только через dataSource;
 * `config.ts` — выбор режима по env, база приложения и email админа;
 * `session.ts` — хранение признака сессии админа (REST-токен / маркер Supabase);
 * `errors.ts` — разбор ошибок для форм и toast.
 */
export {
  API_BASE,
  TOKEN_STORAGE_KEY,
  ApiError,
  apiRequest,
  apiErrorMessage,
  fieldError,
  isApiError,
  onTokenChange,
  onUnauthorized,
  readToken,
  writeToken,
} from './client';
export {
  ADMIN_EMAIL,
  APP_BASE_PATH,
  CONFIG_MISSING_MESSAGE,
  DATA_MODE,
  IS_CONFIG_MISSING,
  IS_SUPABASE_MODE,
  ROUTER_BASENAME,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from './config';
export { dataSource } from './dataSource';
export type { CatalogFilter, DataMode, DataSource, RequestOptions } from './dataSource';
export { SUPABASE_SESSION_STORAGE_KEY, readSessionToken, writeSessionToken } from './session';
export * from './apiSlice';
export * from './errors';
export type * from './types';
