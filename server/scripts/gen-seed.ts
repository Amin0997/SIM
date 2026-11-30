// Одноразовый генератор: server/src/data/seed.ts из app/src/data/seed-*.ts.
// Запуск: npx tsx scripts/gen-seed.ts  (из папки server).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const appData = path.join(root, 'app', 'src', 'data');

const NUMBERS_RE = /export const SEED_NUMBERS: PhoneNumber\[\] = (\[[\s\S]*?\n\]);/;
const TARIFFS_RE = /export const SEED_TARIFFS: Tariff\[\] = (\[[\s\S]*?\n\]);/;

function loadArray(file: string, re: RegExp): any[] {
  const text = readFileSync(file, 'utf8');
  const m = text.match(re);
  if (!m || !m[1]) throw new Error(`Не найден массив в ${file}`);
  const ts = m[1].replace(/(\w+)\s*:\s*(\[[\s\S]*?\]|\{[\s\S]*?\}|[^,\n}]+)/g, '$1: $2')
    // убираем только type-аннотации свойств внутри литералов: "key: value" оставляем.
    ;
  return Function(`"use strict"; return (${m[1]});`)() as any[];
}

const numbers = loadArray(path.join(appData, 'seed-numbers.ts'), NUMBERS_RE);
const tariffs = loadArray(path.join(appData, 'seed-tariffs.ts'), TARIFFS_RE);

const cleanNumbers = numbers.map((n) => {
  const { format, ...rest } = n;
  void format;
  return rest;
});
const cleanTariffs = tariffs.map((t) => {
  const { formats, ...rest } = t;
  void formats;
  return rest;
});

const out = `/**
 * Сиды MegaTon — портированы из app/src/data/seed-numbers.ts и seed-tariffs.ts.
 * Формат получения (format/formats) удалён: любой номер/тариф доступен
 * и как eSIM, и в салоне МегаФона. Остальные поля — как в источнике.
 */
import type { PhoneNumber, Tariff } from '../types.js';

export const SEED_NUMBERS: PhoneNumber[] = ${JSON.stringify(cleanNumbers, null, 2)};

export const SEED_TARIFFS: Tariff[] = ${JSON.stringify(cleanTariffs, null, 2)};
`;

writeFileSync(path.join(here, '..', 'src', 'data', 'seed.ts'), out, 'utf8');
console.log(`numbers: ${cleanNumbers.length}, tariffs: ${cleanTariffs.length}`);
console.log('formats left:', JSON.stringify(cleanNumbers).includes('"format"'), JSON.stringify(cleanTariffs).includes('"formats"'));
