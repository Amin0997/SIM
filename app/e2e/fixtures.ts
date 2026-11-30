import { test as base, expect } from '@playwright/test';

/**
 * Базовый `test` с авто-фикстурой: перед первой загрузкой страницы в тесте
 * чистим persisted-состояние MegaTon, чтобы данные были детерминированными (сиды).
 * Дальнейшие навигации по приложению состояние НЕ чистят — корзина/заказы живут.
 */
export const test = base.extend<{ cleanStorage: string }>({
  cleanStorage: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        try {
          if (!window.sessionStorage.getItem('megaton:e2e-clean')) {
            window.sessionStorage.setItem('megaton:e2e-clean', '1');
            window.localStorage.removeItem('megaton:v1');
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
