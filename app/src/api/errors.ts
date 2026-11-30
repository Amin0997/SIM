import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { NETWORK_ERROR_MESSAGE } from '@/api/client';

/** Ошибка запроса в кэше RTK Query: ответ сервера или сериализованная ошибка JS. */
type QueryError = FetchBaseQueryError | SerializedError | undefined;

/** Ответ сервера с ошибкой: `{ error: { code, message, details? } }`. */
interface ServerErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ path: string; message: string }>;
  };
}

function isFetchError(error: QueryError): error is FetchBaseQueryError {
  return Boolean(error) && typeof error === 'object' && 'status' in (error as object);
}

/**
 * Сообщение из ошибки RTK Query для показа пользователю.
 * Сетевой сбой → «сервер недоступен», 4xx/5xx → message из тела ответа.
 */
export function queryErrorMessage(error: QueryError, fallback = 'Не удалось загрузить данные'): string {
  if (!error) return fallback;
  if (!isFetchError(error)) {
    const message = (error as SerializedError).message;
    return message && message.trim() !== '' ? message : fallback;
  }
  if (error.status === 'CUSTOM_ERROR') {
    return typeof error.error === 'string' && error.error !== '' ? error.error : fallback;
  }
  if (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR') {
    return NETWORK_ERROR_MESSAGE;
  }
  if (typeof error.status === 'number') {
    const data = error.data as ServerErrorBody | string | undefined;
    if (data && typeof data === 'object' && data.error && typeof data.error.message === 'string') {
      return data.error.message;
    }
    if (typeof data === 'string' && data.trim() !== '') return data;
    if (error.status === 401) return 'Требуется вход в админ-панель';
    if (error.status === 403) return 'Недостаточно прав';
    if (error.status === 404) return 'Запись не найдена';
    if (error.status === 409) return 'Конфликт: запись уже существует';
    if (error.status >= 500) return 'Ошибка на сервере. Попробуйте ещё раз.';
    return fallback;
  }
  if (error.status === 'PARSING_ERROR') return 'Сервер ответил неожиданным форматом данных';
  return fallback;
}

/** Поле формы, на которое сервер указал в `details` (например, 'basePrice'). */
export function queryFieldError(error: QueryError, path: string): string | undefined {
  if (!error || !isFetchError(error) || typeof error.status !== 'number') return undefined;
  const data = error.data as ServerErrorBody | undefined;
  if (!data || typeof data !== 'object' || !data.error) return undefined;
  return data.error.details?.find((detail) => detail.path === path)?.message;
}

/** Нужно ли перелогиниться: токен истёк / пароль изменён / нет токена. */
export function isAuthError(error: QueryError): boolean {
  return isFetchError(error) && error.status === 401;
}

/** Сервер недоступен (сеть). */
export function isNetworkError(error: QueryError): boolean {
  return (
    isFetchError(error) && (error.status === 'CUSTOM_ERROR' || error.status === 'FETCH_ERROR')
  );
}
