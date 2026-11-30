import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// @types/node в проект не установлен, поэтому путь считаем через WHATWG URL:
// на Windows убираем ведущий слэш перед буквой диска (file:///A:/... -> A:/...).
const appDir = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(
  /^\/([A-Za-z]:)/,
  '$1',
);
const srcDir = decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(
  /^\/([A-Za-z]:)/,
  '$1',
);

/** Куда проксировать /api: бэкенд MegaTon (server/, Express 5 + JSON-хранилище). */
const API_TARGET = 'http://localhost:4001';

/**
 * База приложения. GitHub Pages раздаёт проект из подпапки `/SIM/`, поэтому для
 * деплоя сборка делается с `VITE_BASE_PATH=/SIM/` (workflow подставляет сам).
 * Локально переменной нет → `/` — привычные адреса и Vite-прокси.
 */
function normalizeBasePath(value: string | undefined): string {
  const raw = (value ?? '').trim();
  if (raw === '' || raw === '/') return '/';
  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export default defineConfig(({ mode }) => {
  // VITE_* читаем и из .env-файлов, и из переменных окружения процесса (CI).
  const env = loadEnv(mode, appDir, 'VITE_');
  const base = normalizeBasePath(env.VITE_BASE_PATH);

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': srcDir,
      },
    },
    server: {
      port: 5173,
      open: false,
      // Клиент всегда ходит на относительный /api/...; в dev запросы уходят на
      // http://localhost:4001 (cd server && npm run dev). В Supabase-режиме
      // (VITE_SUPABASE_* заданы) прокси не используется.
      proxy: {
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
        },
      },
    },
  };
});
