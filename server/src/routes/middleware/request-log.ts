import type { RequestHandler } from 'express';
import type { JsonDb } from '../../db/json-db.js';
import { log } from '../../lib/log.js';

/** Лог операций: '[numbers] POST /api/numbers 201 5ms'. */
export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const scope = req.originalUrl.split('/')[2] ?? 'http';
    log(scope, `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
};

/**
 * Счётчик запросов в базе (на странице обзора админки показывается «запросов
 * к API»). Пишем в файл не чаще раза в 20 запросов, чтобы не гонять диск.
 */
export function requestStats(db: JsonDb): RequestHandler {
  let pending = 0;
  return (req, res, next) => {
    res.on('finish', () => {
      pending += 1;
      if (pending < 20) return;
      pending = 0;
      db.mutate((data) => {
        data.settings.stats.requests += 1;
      }).catch(() => undefined);
    });
    next();
  };
}
