import { randomBytes } from 'node:crypto';

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Короткий url-friendly идентификатор (время + случайность). */
export function createId(prefix: string, size = 6): string {
  const bytes = randomBytes(size);
  let suffix = '';
  for (const byte of bytes) suffix += ALPHABET[byte % ALPHABET.length];
  const stamp = Date.now().toString(36);
  return `${prefix}-${stamp}${suffix}`;
}

/** slug из произвольной строки: 'МегаФон Ультра' -> 'megafon-ultra' -> 'slug-xxxx'. */
export function slugify(input: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
    й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
    у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
    э: 'e', ю: 'yu', я: 'ya',
  };
  const latin = input
    .toLowerCase()
    .split('')
    .map((char) => map[char] ?? char)
    .join('');
  return latin
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Уникальный slug в пределах существующих id: при коллизии добавляет '-2', '-3'... */
export function uniqueId(desired: string, prefix: string, existing: Set<string>): string {
  const base = slugify(desired) || prefix;
  if (!existing.has(base)) return base;
  let counter = 2;
  while (existing.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

export const ORDER_PREFIX = 'MT';
