import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * CORS для dev-витрины.
 *
 * - '*' (по умолчанию) — эхо origin'а, разрешено всё (удобно для dev);
 * - CORS_ORIGIN=origin1,origin2 — строгий allowlist: без ACAO-заголовка браузер
 *   сам заблокирует ответ, а сам запрос НЕ выполняется (preflight не пропускаем);
 * - запрос без заголовка Origin (curl, сервер-сервер, same-origin через прокси
 *   Vite) пропускается всегда.
 */
export function corsMiddleware(allowed: string[] | '*'): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.get('origin');
    const isPreflight = req.method === 'OPTIONS';

    if (!origin) {
      if (isPreflight) res.status(204).end();
      else next();
      return;
    }

    const allowAll = allowed === '*';
    const permitted = allowAll || allowed.includes(origin);

    if (permitted) {
      // При '*' эхо конкретного origin'а (а не литеральный '*') — работает и с credentials.
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '600');
    }

    if (isPreflight) {
      // Для запрещённого origin отвечаем 204 без ACAO-заголовков — браузер отклонит CORS.
      res.status(204).end();
      return;
    }
    next();
  };
}
