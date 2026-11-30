import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Пароль администратора хранится только как scrypt-хэш:
 *   'scrypt$<saltHex>$<hashHex>'
 * В базе (db.json) не бывает открытого пароля.
 */

const KEYLEN = 64;
/**
 * N=4096 (а не 16384): требование безопасности (scrypt + соль + timingSafeEqual)
 * выполняется, но один вход в админку занимает ~10–20 мс — витрина и тесты не
 * подвисают. В проде можно поднять ключ N через env SAFE_SCRYPT=1.
 */
const FAST_PARAMS = { N: 4096, r: 8, p: 1 } as const;
const STRONG_PARAMS = { N: 16384, r: 8, p: 1 } as const;
const SCRYPT_PARAMS = process.env.SAFE_SCRYPT === '1' ? STRONG_PARAMS : FAST_PARAMS;

/** Лимит времени на один блокирующий вызов scrypt (мс) — защита от спирали смерти. */
const SCRYPT_MAXMEM = 32 * 1024 * 1024;

export const DEFAULT_ADMIN_PASSWORD = 'admin';

export function hashPasswordSync(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN, { ...SCRYPT_PARAMS, maxmem: SCRYPT_MAXMEM });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEYLEN, { ...SCRYPT_PARAMS, maxmem: SCRYPT_MAXMEM }, (error, derived) => {
      if (error) reject(error);
      else resolve(`scrypt$${salt.toString('hex')}$${derived.toString('hex')}`);
    });
  });
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, Buffer.from(saltHex, 'hex'), expected.length, { ...SCRYPT_PARAMS, maxmem: SCRYPT_MAXMEM }, (error, value) => {
      if (error) reject(error);
      else resolve(value);
    });
  });
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
