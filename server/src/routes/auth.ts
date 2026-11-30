import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { log } from '../lib/log.js';
import { hashPassword, verifyPassword } from '../db/password.js';
import { issueToken } from '../lib/tokens.js';
import { changePasswordSchema, loginSchema, validate } from '../schemas/index.js';
import type { AppDeps } from './index.js';
import { requireAdmin } from './middleware/auth.js';

/**
 * Авторизация админки.
 *
 * POST /api/auth/login            { password }              -> { token, expiresAt, admin }
 * POST /api/auth/logout           (Bearer)                 -> { ok: true }  (клиент стирает токен)
 * GET  /api/auth/me               (Bearer)                 -> { admin, expiresAt }
 * POST /api/auth/change-password  (Bearer) { currentPassword?, newPassword }
 *                                 -> { ok, token, expiresAt } — старые токены отзываются
 */
export function createAuthRouter(deps: AppDeps): Router {
  const router = Router();
  const guard = requireAdmin(deps);

  router.post('/login', async (req, res, next) => {
    try {
      const body = validate(loginSchema, req.body ?? {});
      const admin = deps.db.db.settings.admin;
      const valid = await verifyPassword(body.password, admin.passwordHash);
      if (!valid) {
        log('auth', 'неудачный вход: неверный пароль');
        throw ApiError.unauthorized('Неверный пароль', 'INVALID_CREDENTIALS');
      }
      const { token, expiresAt } = issueToken(
        deps.config.tokenSecret,
        admin.passwordHash,
        deps.config.tokenTtlHours * 3_600_000,
      );
      log('auth', 'вход администратора');
      res.json({ token, expiresAt, admin: { login: 'admin' } });
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', guard, (_req, res) => {
    res.json({
      admin: { login: 'admin' },
      expiresAt: _req.admin?.expiresAt ?? null,
    });
  });

  router.post('/logout', guard, (_req, res) => {
    log('auth', 'выход администратора');
    res.json({ ok: true });
  });

  router.post('/change-password', guard, async (req, res, next) => {
    try {
      const body = validate(changePasswordSchema, req.body ?? {});
      const admin = deps.db.db.settings.admin;

      // currentPassword необязателен (валидный Bearer уже подтверждает доступ),
      // но если передан — должен быть верным.
      if (body.currentPassword !== undefined && body.currentPassword !== '') {
        const currentValid = await verifyPassword(body.currentPassword, admin.passwordHash);
        if (!currentValid) {
          throw ApiError.unauthorized('Текущий пароль неверен', 'INVALID_CREDENTIALS');
        }
      }

      const newHash = await hashPassword(body.newPassword);
      await deps.db.mutate((db) => {
        db.settings.admin = { passwordHash: newHash, updatedAt: new Date().toISOString() };
      });

      // Старый токен теперь отозван (pwdv изменился) — выдаём новый.
      const { token, expiresAt } = issueToken(
        deps.config.tokenSecret,
        newHash,
        deps.config.tokenTtlHours * 3_600_000,
      );
      log('auth', 'пароль администратора изменён');
      res.json({ ok: true, token, expiresAt });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
