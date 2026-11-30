#!/usr/bin/env node
/**
 * Postbuild для GitHub Pages: создаёт `dist/404.html` — SPA-fallback.
 *
 * GitHub Pages на неизвестный путь отдаёт 404.html, поэтому прямые ссылки
 * `/SIM/numbers`, `/SIM/admin/orders` без этого файла ломаются. Схема
 * spa-github-pages: 404.html — копия index.html с маленьким скриптом, который
 * переписывает URL в `<base>?/<исходный путь>` (query и hash сохраняются),
 * после чего GitHub отдаёт index.html. Парный скрипт в index.html (см.
 * `index.html`, блок «GitHub Pages SPA fallback») возвращает адресную строку в
 * исходный вид до инициализации React Router.
 *
 * База берётся из самой сборки (`dist/index.html` уже содержит префикс в путях
 * к assets), поэтому скрипту не важны env-файлы — он одинаково работает для
 * локального `npm run build` и для CI с `VITE_BASE_PATH=/SIM/`.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const indexPath = resolve(distDir, 'index.html');
const notFoundPath = resolve(distDir, '404.html');

if (!existsSync(indexPath)) {
  console.error('[gen-404] Не найден dist/index.html — сначала выполните vite build.');
  process.exit(1);
}

const html = readFileSync(indexPath, 'utf8');

/** Префикс, с которым Vite записал пути к assets: '/SIM/', '/', './'. */
function detectBaseFromHtml(source) {
  const match = /(?:src|href)="([^"]*?)assets\/[^"]+"/.exec(source);
  if (!match) return null;
  const prefix = match[1];
  if (prefix === '' || prefix === '/') return '/';
  if (prefix.startsWith('/')) return prefix.endsWith('/') ? prefix : `${prefix}/`;
  return null;
}

/** Резерв: env-переменная или '/' (если разметка Vite когда-нибудь изменится). */
function normalizeBasePath(value) {
  const raw = (value ?? '').trim();
  if (raw === '' || raw === '/') return '/';
  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

const base = detectBaseFromHtml(html) ?? normalizeBasePath(process.env.VITE_BASE_PATH);
/** Сколько сегментов пути съедает база: '/SIM/' → 1, '/' → 0. */
const segmentCount = base.split('/').filter(Boolean).length;

/**
 * Классический редирект spa-github-pages: сохраняет путь после базы, query и
 * hash, приводя URL к виду "/SIM/?/numbers?x=1". Символ '&' кодируется '~and~',
 * чтобы query не смешался с разделителем пути.
 */
const redirectScript = `<script>
      /*
       * GitHub Pages SPA fallback (spa-github-pages): прямой URL /SIM/numbers
       * превращается в /SIM/?/numbers — GitHub отдаёт index.html, а парный скрипт
       * в index.html восстанавливает исходный путь до старта React Router.
       */
      (function (l) {
        l.replace(
          l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
            l.pathname.split('/').slice(0, 1 + ${segmentCount}).join('/') +
            '/?/' +
            l.pathname.slice(1).split('/').slice(${segmentCount}).join('/').replace(/&/g, '~and~') +
            (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
            l.hash,
        );
      })(window.location);
    </script>`;

const notFoundHtml = html.includes('</head>')
  ? html.replace('</head>', `  ${redirectScript}\n  </head>`)
  : `${html}\n${redirectScript}`;

writeFileSync(notFoundPath, notFoundHtml, 'utf8');

// Проверяем, что парный «decode»-скрипт есть в index.html: без него редирект
// приведёт на ?/… и BrowserRouter увидит неверный путь.
if (!html.includes("location.search.charAt(1) !== '/'")) {
  console.warn(
    '[gen-404] ВНИМАНИЕ: в index.html не найден decode-скрипт SPA-fallback — прямые ссылки могут открывать не тот маршрут.',
  );
}

console.log(
  `[gen-404] dist/404.html готов (base="${base}", segmentCount=${segmentCount}).`,
);
