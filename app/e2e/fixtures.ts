import { test as base, expect } from '@playwright/test';

/**
 * Базовый `test` с авто-фикстурой: перед первой загрузкой страницы в тесте
 * чистим клиентское состояние MegaTon, чтобы сценарии были детерминированными.
 *
 * Каталог номеров/тарифов и заказы живут на сервере (`server/data/db.json`),
 * поэтому localStorage теперь содержит только корзину (`megaton:cart`) и токен
 * админа (`megaton:token`). Старый ключ `megaton:v1` больше не используется —
 * его удаляем, чтобы кэш от прошлых версий не мешал.
 */
export const test = base.extend<{ cleanStorage: string }>({
  cleanStorage: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        try {
          if (!window.sessionStorage.getItem('megaton:e2e-clean')) {
            window.sessionStorage.setItem('megaton:e2e-clean', '1');
            window.localStorage.removeItem('megaton:v1');
            window.localStorage.removeItem('megaton:cart');
            window.localStorage.removeItem('megaton:token');
          }
        } catch {
          // Приватный режим/недоступное хранилище — не мешаем тесту упасть дальше по делу.
        }
      });
      await use('ready');
    },
    { auto: true },
  ],
});

export { expect };
