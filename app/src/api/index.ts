/**
 * Публичный API слоя интеграции с бэкендом.
 *
 * `client.ts` — транспорт (fetch + токен + ошибки), `apiSlice.ts` — RTK Query
 * (кэш, теги, хуки), `errors.ts` — разбор ошибок для форм и toast.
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
export * from './apiSlice';
export * from './errors';
export type * from './types';
