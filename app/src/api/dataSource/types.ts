/**
 * Контракт слоя данных MegaTon.
 *
 * Всё приложение (RTK Query, хуки, страницы) работает с этим интерфейсом, а не
 * с конкретным бэкендом. Реализаций две:
 *  - `rest.ts`     — текущий REST API `../server` (fetch + Bearer-токен);
 *  - `supabase.ts` — production: supabase-js (таблицы + RPC + Supabase Auth).
 *
 * Выбор делает `dataSource/index.ts` по переменным окружения (см. `api/config.ts`).
 * Методы возвращают уже доменные типы (`ApiNumber`, `ApiTariff`, `ApiOrder`) —
 * поэтому RTK Query и UI не знают про snake_case и формат ответа конкретной БД.
 */

import type {
  ApiCategory,
  ApiNumber,
  ApiOrder,
  ApiStorefrontCard,
  ApiTariff,
  CategoryInput,
  ChangePasswordRequest,
  ChangePasswordResponse,
  CreateOrderRequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MutationOk,
  NumberInput,
  NumberPatch,
  OrdersQuery,
  StorefrontCardInput,
  TariffInput,
  TariffPatch,
} from '@/api/types';
import type { DataMode } from '@/api/config';

export type { DataMode };

/** Общие опции запроса: отмена при размонтировании компонента/повторе. */
export interface RequestOptions {
  signal?: AbortSignal;
}

/** Фильтр каталога: `active` не задан — все строки (админка), иначе только active/hidden. */
export interface CatalogFilter {
  active?: boolean;
}

/** Ключ здоровья бэкенда (страница/диагностика; в Supabase-режиме — заглушка). */
export type HealthResponse = { status: string; [key: string]: unknown };

/**
 * Единый интерфейс источника данных. Порядок методов повторяет REST API
 * `../server` — так проще сверять реализации.
 */
export interface DataSource {
  /** Какой режим реализован (нужен UI для пары подсказок и RTK Query-инвалидации). */
  readonly mode: DataMode;

  /* -------------------------------- номера -------------------------------- */
  listNumbers(query?: CatalogFilter, options?: RequestOptions): Promise<ApiNumber[]>;
  getNumber(id: string, options?: RequestOptions): Promise<ApiNumber>;
  createNumber(input: NumberInput, options?: RequestOptions): Promise<ApiNumber>;
  updateNumber(id: string, changes: NumberPatch, options?: RequestOptions): Promise<ApiNumber>;
  deleteNumber(id: string, options?: RequestOptions): Promise<MutationOk>;

  /* -------------------------------- тарифы -------------------------------- */
  listTariffs(query?: CatalogFilter, options?: RequestOptions): Promise<ApiTariff[]>;
  getTariff(id: string, options?: RequestOptions): Promise<ApiTariff>;
  createTariff(input: TariffInput, options?: RequestOptions): Promise<ApiTariff>;
  updateTariff(id: string, changes: TariffPatch, options?: RequestOptions): Promise<ApiTariff>;
  deleteTariff(id: string, options?: RequestOptions): Promise<MutationOk>;

  /* --------------------------- витрина (герой) ---------------------------- */
  /** Карточки-плашки на главной: публичное чтение (REST/Supabase). */
  listStorefrontCards(options?: RequestOptions): Promise<ApiStorefrontCard[]>;
  /** Добавить карточку (только админ). */
  createStorefrontCard(
    input: StorefrontCardInput,
    options?: RequestOptions,
  ): Promise<ApiStorefrontCard>;
  /** Полная замена полей карточки (только админ). */
  updateStorefrontCard(
    id: string,
    input: StorefrontCardInput,
    options?: RequestOptions,
  ): Promise<ApiStorefrontCard>;
  /** Удалить карточку (только админ). */
  deleteStorefrontCard(id: string, options?: RequestOptions): Promise<MutationOk>;

  /* ------------------------------- категории ------------------------------- */
  /** Справочник категорий: публичное чтение (витрина и формы админки). */
  listCategories(options?: RequestOptions): Promise<ApiCategory[]>;
  /** Добавить категорию (только админ). */
  createCategory(input: CategoryInput, options?: RequestOptions): Promise<ApiCategory>;
  /** Удалить категорию; сервер не даст, если в ней есть номера. */
  deleteCategory(id: string, options?: RequestOptions): Promise<MutationOk>;

  /* -------------------------------- заказы -------------------------------- */
  /** Заказы админки; `status: 'all'`/не задан — все, `new`/`completed` — фильтр. */
  listOrders(query?: OrdersQuery, options?: RequestOptions): Promise<ApiOrder[]>;
  /** Публичное создание заказа: цены и итог считает бэкенд. */
  createOrder(input: CreateOrderRequest, options?: RequestOptions): Promise<ApiOrder>;
  completeOrder(id: string, options?: RequestOptions): Promise<ApiOrder>;
  deleteOrder(id: string, options?: RequestOptions): Promise<MutationOk>;

  /* -------------------------------- сессия -------------------------------- */
  login(input: LoginRequest, options?: RequestOptions): Promise<LoginResponse>;
  logout(options?: RequestOptions): Promise<MutationOk>;
  me(options?: RequestOptions): Promise<MeResponse>;
  changePassword(
    input: ChangePasswordRequest,
    options?: RequestOptions,
  ): Promise<ChangePasswordResponse>;

  /* ------------------------------- служебное ------------------------------ */
  health(options?: RequestOptions): Promise<HealthResponse>;
}
