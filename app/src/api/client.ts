/**
 * Тонкий fetch-клиент для локального REST API MegaTon (`../server`).
 *
 * Отвечает только за транспорт: базовый URL, Bearer-токен, JSON, разбор ошибок
 * сервера (`{ error: { code, message, details } }`) и сетевые сбои. Поверх него
 * работает REST-реализация источника данных (`dataSource/rest.ts`), а кэш и
 * хуки — в RTK Query (`apiSlice.ts`). В Supabase-режиме этот модуль не
 * используется для запросов (остаётся только общий `ApiError`/ошибки).
 *
 * Все запросы идут на относительный `/api/...` — и в dev (Vite-прокси), и в
 * production (один origin с сервером), поэтому CORS на клиенте не нужен.
 */

import type { ApiErrorBody } from '@/api/types';

/** База API. Относительный путь, чтобы работал Vite-прокси. */
export const API_BASE = '/api';

/** Ключ localStorage с Bearer-токеном администратора. */
export const TOKEN_STORAGE_KEY = 'megaton:token';

export const NETWORK_ERROR_MESSAGE =
  'Сервер недоступен. Проверьте, что бэкенд запущен (cd server && npm run dev), и повторите.';

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();
const tokenListeners = new Set<(token: string | null) => void>();

/**
 * Подписка на «сессия истекла» (401 от сервера для запроса с токеном).
 * Стор использует её, чтобы разлогинить админа и показать toast.
 */
export function onUnauthorized(listener: Listener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/** Подписка на изменение токена (ключ `megaton:token`). */
export function onTokenChange(listener: (token: string | null) => void): () => void {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  for (const listener of unauthorizedListeners) listener();
}

/* ---------------------------- localStorage ---------------------------- */

export function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    return token && token.trim() !== '' ? token : null;
  } catch {
    return null;
  }
}

export function writeToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Приватный режим/переполнение — сессия просто не переживёт перезагрузку.
  }
  for (const listener of tokenListeners) listener(token);
}

/* ------------------------------- ошибки ------------------------------- */

/**
 * Ошибка API. `status` появляется и у сетевых сбоев: 0 — сервер не ответил.
 * `details` — ошибки валидации zod в виде `{ path, message }`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (details) this.details = details;
  }

  /** Сервер недоступен (сеть/DNS/отказ в соединении). */
  get isNetworkError(): boolean {
    return this.status === 0;
  }

  /** Сессия истекла или токен невалиден. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Человекочитаемое сообщение для toast/ошибки на экране. */
export function apiErrorMessage(error: unknown, fallback = 'Не удалось выполнить запрос'): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Ошибка конкретного поля формы из `details` (например, basePrice). */
export function fieldError(error: unknown, path: string): string | undefined {
  if (!isApiError(error) || !error.details) return undefined;
  return error.details.find((detail) => detail.path === path)?.message;
}

/* -------------------------------- запрос ------------------------------- */

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Тело запроса — сериализуется в JSON. */
  body?: unknown;
  /** Добавить `Authorization: Bearer <токен>`. */
  auth?: boolean;
  signal?: AbortSignal;
  /** При 401 вызвать глобальный обработчик «сессия истекла». По умолчанию — если был токен. */
  onUnauthorized?: boolean;
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>): string {
  const base = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE}${base}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function toApiError(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === 'object' && 'error' in payload) {
    const body = payload as ApiErrorBody;
    const code = typeof body.error?.code === 'string' ? body.error.code : 'INTERNAL';
    const message =
      typeof body.error?.message === 'string' && body.error.message.trim() !== ''
        ? body.error.message
        : `Ошибка ${status}`;
    return new ApiError(status, code, message, body.error?.details);
  }
  const message = typeof payload === 'string' && payload.trim() !== '' ? payload : `Ошибка ${status}`;
  return new ApiError(status, 'INTERNAL', message);
}

/**
 * Выполняет запрос и возвращает распарсенный JSON.
 * Бросает `ApiError` при не-2xx, сетевом сбое и не-JSON теле.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions & { query?: Record<string, string | number | boolean | undefined> } = {},
): Promise<T> {
  const { method = 'GET', body, auth = false, signal, query } = options;
  const token = auth || readToken() ? readToken() : null;

  const headers = new Headers({ Accept: 'application/json' });
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const apiError = toApiError(response.status, payload);
    const shouldNotify = options.onUnauthorized ?? Boolean(token);
    if (response.status === 401 && shouldNotify) notifyUnauthorized();
    throw apiError;
  }

  return payload as T;
}
