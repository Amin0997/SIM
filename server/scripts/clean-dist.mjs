// tsc сам по себе копирует только скомпилированный JS, но seed-данные
// импортируются как обычные .ts модули — после сборки они уже в dist.
// Этот скрипт лишь удаляет *.tsbuildinfo-мусор, если он появился в dist.
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

async function clean(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await clean(full);
    } else if (entry.name.endsWith('.tsbuildinfo')) {
      await rm(full, { force: true });
    }
  }
}

await clean(distDir);
