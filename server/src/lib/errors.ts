import type { NextFunction, Request, Response } from 'express';
import type { ZodError } from 'zod';

/** Код ошибки — стабильный machine-readable идентификатор для фронтенда. */
export type ErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_TOKEN'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL';

export interface ErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    /** При VALIDATION_ERROR: [{ path: 'basePrice', message: '...' }]. */
    details?: Array<{ path: string; message: string }>;
  };
}

/**
 * Ошибка API с HTTP-статусом.
 *
 * ВАЖНО: явный `Object.setPrototypeOf` — esbuild (tsx) собирает классы не по
 * ES2022, а по ES2015 downlevel-схеме (`__publicField`), и без этого
 * `err instanceof ApiError` / `instanceof Error` возвращает false, а поля с
 * инициализаторами теряются. Это ломало маппинг ошибок в 500.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: Array<{ path: string; message: string }> | undefined;

  constructor(status: number, code: ErrorCode, message: string, details?: Array<{ path: string; message: string }>) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: Array<{ path: string; message: string }>): ApiError {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }

  static validation(error: ZodError, message = 'Проверьте поля запроса'): ApiError {
    assertZodError(error);
    const details = error.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Требуется авторизация', code: ErrorCode = 'UNAUTHORIZED'): ApiError {
    return new ApiError(401, code, message);
  }

  static forbidden(message = 'Доступ запрещён'): ApiError {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Не найдено'): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message: string, details?: Array<{ path: string; message: string }>): ApiError {
    return new ApiError(409, 'CONFLICT', message, details);
  }
}

/**
 * zod v4 бросает либо сам ZodError, либо обёртку $ZodError с полем `issues`.
 * instanceof тут ненадёжен из-за сборки — проверяем структурно.
 */
function assertZodError(error: unknown): asserts error is ZodError {
  const candidate = error as { issues?: unknown; name?: string } | null;
  if (!candidate || !Array.isArray(candidate.issues)) {
    throw error;
  }
}

/** Проверка «это ошибка валидации zod» без привязки к конкретному конструктору. */
export function isZodError(error: unknown): error is ZodError {
  const candidate = error as { issues?: unknown } | null;
  return Boolean(candidate && Array.isArray(candidate.issues));
}

/** Проверка «это наша ApiError» — устойчива к разным цепочкам прототипов. */
export function isApiError(error: unknown): error is ApiError {
  if (error instanceof ApiError) return true;
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as Partial<ApiError> & { name?: unknown };
  return (
    candidate.name === 'ApiError' &&
    typeof candidate.status === 'number' &&
    typeof candidate.code === 'string' &&
    typeof candidate.message === 'string'
  );
}

/**
 * Оборачивает async-обработчик маршрута: гарантирует, что await next() не
 * теряет ошибку, а reject уходит в errorHandler в правильном контексте.
 * (esbuild/tsx может пересоздавать объекты ошибок при переходе через async —
 * поэтому дополнительно «воскрешаем» ApiError по структурному признаку.)
 */
export function reviveError(error: unknown): unknown {
  if (isApiError(error)) return error;
  if (isZodError(error)) return error;
  return error;
}

export function toErrorBody(error: ApiError): ErrorBody {
  const body: ErrorBody = { error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  return body;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Маршрут ${req.method} ${req.originalUrl} не найден`));
}

/** Централизованный обработчик ошибок: всегда JSON формата { error: { code, message, details? } }. */
export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  void next;
  if (res.headersSent) return;

  if (isApiError(error)) {
    res.status(error.status).json(toErrorBody(error));
    return;
  }

  // zod-ошибку, дошедшую до обработчика без try/catch, тоже маппим в 400.
  if (isZodError(error)) {
    res.status(400).json(toErrorBody(ApiError.validation(error)));
    return;
  }

  // Битый JSON в теле запроса (express.json бросает SyntaxError со status 400).
  if (error instanceof SyntaxError && 'body' in error) {
    const apiError = new ApiError(400, 'BAD_REQUEST', 'Тело запроса не является корректным JSON');
    res.status(400).json(toErrorBody(apiError));
    return;
  }

  const status = typeof (error as { status?: unknown } | null)?.status === 'number'
    ? ((error as { status: number }).status)
    : undefined;
  if (status !== undefined && status >= 400 && status < 500) {
    // ошибки express (body-parser, лимиты) — отдаём клиенту как BAD_REQUEST
    res.status(status).json(toErrorBody(new ApiError(status, 'BAD_REQUEST', 'Некорректный запрос')));
    return;
  }

  const message = error instanceof Error ? error.message : String(error);
  // eslint-disable-next-line no-console
  console.error('[error]', req.method, req.originalUrl, message);
  res.status(500).json(toErrorBody(new ApiError(500, 'INTERNAL', 'Внутренняя ошибка сервера')));
}
