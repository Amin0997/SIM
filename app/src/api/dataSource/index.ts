/**
 * Выбор источника данных по переменным окружения сборки.
 *
 *  - `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` заданы → Supabase
 *    (production: GitHub Pages, REST-сервер не нужен);
 *  - иначе → REST API `../server` (локальная разработка и e2e, поведение как до
 *    перехода на Supabase).
 *
 * Остальной код (RTK Query endpoints, хуки, страницы) импортирует только
 * `dataSource` и типы из этого модуля — конкретную реализацию не знает.
 */

import { IS_SUPABASE_MODE } from '@/api/config';
import { restDataSource } from './rest';
import { supabaseDataSource } from './supabase';
import type { DataSource } from './types';

export const dataSource: DataSource = IS_SUPABASE_MODE ? supabaseDataSource : restDataSource;

export * from './types';
export { getSupabaseClient } from './supabase';
