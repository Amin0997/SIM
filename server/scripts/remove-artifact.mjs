// Аккуратно убирает тестовый артефакт из demo-базы (только при остановленном сервере).
// Запуск: node scripts/remove-artifact.mjs <tariffId>
import { readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';

const id = process.argv[2];
if (!id) {
  console.error('usage: node scripts/remove-artifact.mjs <tariffId>');
  process.exit(1);
}
const file = path.resolve('data', 'db.json');
const db = JSON.parse(await readFile(file, 'utf8'));
const before = db.tariffs.length;
db.tariffs = db.tariffs.filter((t) => t.id !== id);
if (db.tariffs.length === before) {
  console.log(`тариф ${id} не найден — ничего не изменилось`);
  process.exit(0);
}
const tmp = `${file}.tmp`;
await writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
await rename(tmp, file);
console.log(`удалён ${id}: тарифов было ${before}, стало ${db.tariffs.length}`);
