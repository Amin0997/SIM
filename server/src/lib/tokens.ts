import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Токены админки: HMAC-SHA256-подпись, формат `<payloadBase64url>.<sigBase64url>`.
 * Payload: { sub: 'admin', pwdv: <sha256 от passwordHash, 16 hex>, exp: <ms> }.
 *
 * - секрет берётся из конфига (env TOKEN_SECRET или сгенерированный data/.secret);
 * - токен недействителен сразу после смены пароля (pwdv меняется) — это и есть
 *   серверный отзыв сессий без ведения списка токенов;
 * - подпись проверяется timingSafeEqual.
 */

export interface TokenPayload {
  sub: 'admin';
  /** Отпечаток текущего хэша пароля: при смене пароля старые токены умирают. */
  pwdv: string;
  /** Время истечения, ms since epoch. */
  exp: number;
}

const HEADER_PREFIX = 'v1';

export function passwordVersion(passwordHash: string): string {
  return createHmac('sha256', 'pwdv').update(passwordHash).digest('hex').slice(0, 16);
}

function sign(secret: string, body: string): string {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function issueToken(secret: string, passwordHash: string, ttlMs: number): { token: string; expiresAt: string } {
  const exp = Date.now() + ttlMs;
  const payload: TokenPayload = { sub: 'admin', pwdv: passwordVersion(passwordHash), exp };
  const body = `${HEADER_PREFIX}.${Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')}`;
  return {
    token: `${body}.${sign(secret, body)}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export type TokenCheck =
  | { ok: true; payload: TokenPayload }
  | { ok: false; reason: 'malformed' | 'invalid' | 'expired' | 'revoked' };

export function verifyToken(secret: string, token: string, currentPasswordHash: string): TokenCheck {
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'malformed' };
  const [version, payloadPart, signature] = parts as [string, string, string];
  if (version !== HEADER_PREFIX) return { ok: false, reason: 'malformed' };

  const body = `${version}.${payloadPart}`;
  const expected = Buffer.from(sign(secret, body), 'utf8');
  const provided = Buffer.from(signature, 'utf8');
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return { ok: false, reason: 'invalid' };
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')) as TokenPayload;
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (payload.sub !== 'admin' || typeof payload.exp !== 'number') return { ok: false, reason: 'malformed' };
  if (payload.exp <= Date.now()) return { ok: false, reason: 'expired' };
  if (payload.pwdv !== passwordVersion(currentPasswordHash)) return { ok: false, reason: 'revoked' };
  return { ok: true, payload };
}

/** Секрет по умолчанию: data/.secret (создаётся при первом старте, права 0o600). */
export function generateSecret(): string {
  return randomBytes(48).toString('hex');
}
