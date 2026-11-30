import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ApiError } from '../../lib/errors.js';
import { verifyToken } from '../../lib/tokens.js';

/**
 * Требует `Authorization: Bearer <token>`.
 * 401 — токена нет, он битый, истёк или отозван сменой пароля.
 */
export function requireAdmin(deps: { db: { db: { settings: { admin: { passwordHash: string } } } } }): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    if (!match || !match[1]) {
      next(ApiError.unauthorized('Требуется Bearer-токен администратора'));
      return;
    }
    const token = match[1].trim();
    const passwordHash = deps.db.db.settings.admin.passwordHash;
    const check = verifyToken(req.deps.config.tokenSecret, token, passwordHash);
    if (!check.ok) {
      const message =
        check.reason === 'expired'
          ? 'Срок действия токена истёк, войдите заново'
          : check.reason === 'revoked'
            ? 'Сессия недействительна: пароль был изменён, войдите заново'
            : 'Недействительный токен';
      next(ApiError.unauthorized(message, 'INVALID_TOKEN'));
      return;
    }
    req.admin = { sub: 'admin', expiresAt: new Date(check.payload.exp).toISOString(), token };
    next();
  };
}

/**
 * Оставляет без изменений GET/HEAD/OPTIONS, а все мутирующие методы требует
 * авторизовать (используется на коллекциях номеров/тарифов).
 */
export function adminOnlyMutations(deps: Parameters<typeof requireAdmin>[0]): RequestHandler {
  const guard = requireAdmin(deps);
  return (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    guard(req, res, next);
  };
}
