import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// @types/node в проект не установлен, поэтому путь считаем через WHATWG URL:
// на Windows убираем ведущий слэш перед буквой диска (file:///A:/... -> A:/...).
const srcDir = decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(
  /^\/([A-Za-z]:)/,
  '$1',
);

/** Куда проксировать /api: бэкенд MegaTon (server/, Express 5 + JSON-хранилище). */
const API_TARGET = 'http://localhost:4001';

export default defineConfig({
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
    // http://localhost:4001 (cd server && npm run dev), в production сервер и
    // сайт раздаются с одного origin.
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
});
