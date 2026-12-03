import type { Category } from '../types.js';

const CREATED_AT = '2025-02-04T10:00:00.000Z';

/** Категории демо-каталога (только для тестов; в бою справочник пустой). */
export const SEED_CATEGORIES: Category[] = ['красивые', 'зеркальные', 'простые'].map(
  (name, index) => ({ id: `cat-${index + 1}`, name, createdAt: CREATED_AT }),
);
