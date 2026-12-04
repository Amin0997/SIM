import type {
  Category,
  CustomerInfo,
  Order,
  OrderItem,
  PhoneNumber,
  StorefrontCard,
  Tariff,
  TariffCategory,
  TariffPackage,
} from '@/types';

/**
 * Типы запросов/ответов HTTP API MegaTon.
 *
 * Источник истины — сервер (server/src/routes/*, server/src/schemas/index.ts):
 *  - тела запросов валидируются zod; `format`/`formats` не принимаются вообще;
 *  - списки отдаются конвертом `{ items, total, ... }`;
 *  - заказ создаётся из позиций, цены и итог считает сервер.
 */

/** Ошибка API в формате `{ error: { code, message, details? } }`. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

/** Конверт коллекций: `GET /api/numbers|tariffs|orders`. */
export interface ListResponse<T> {
  items: T[];
  total: number;
}

/* --------------------------------- номера -------------------------------- */

/** Номер в ответе API: модель + сервером посчитанная итоговая цена. */
export interface ApiNumber extends PhoneNumber {
  /** manualPrice, если задана, иначе базовая цена со скидкой. */
  finalPrice: number;
}

/** Тело POST/PATCH /api/numbers. Номер можно присылать в любом виде — сервер нормализует. */
export interface NumberInput {
  number: string;
  category: PhoneNumber['category'];
  basePrice: number;
  discountPercent: number;
  manualPrice: number | null;
  tags: string[];
  description?: string;
  /** Бейдж «популярный номер недели» (в админке — переключатель). */
  popular: boolean;
  active: boolean;
}

export type NumberPatch = Partial<NumberInput>;

/* -------------------------------- тарифы --------------------------------- */

export interface TariffPackageInput {
  id?: string;
  title: string;
  internetGb: TariffPackage['internetGb'];
  minutes: TariffPackage['minutes'];
  sms: TariffPackage['sms'];
  socialUnlimited: boolean;
  priceAddon?: number;
}

/** Тело POST/PATCH /api/tariffs. `formats` на сервере больше нет. */
export interface TariffInput {
  name: string;
  price: number;
  oldPrice: number | null;
  description: string;
  packages: TariffPackageInput[];
  categories: TariffCategory[];
  popular: boolean;
  active: boolean;
}

export type TariffPatch = Partial<TariffInput>;

export type ApiTariff = Tariff;

/* -------------------------------- заказы --------------------------------- */

/**
 * Заказ создаётся только из позиций: цены и сумму считает сервер, чтобы итог
 * нельзя было подменить из браузера. Ответ — сам созданный заказ.
 */
export interface CreateOrderRequest {
  customer: CustomerInfo;
  items: Array<{ kind: OrderItem['kind']; id: string; qty: number }>;
}

export type ApiOrder = Order;

/**
 * Фильтр списка заказов в админке: `new` — новые (раздел «Заказы»),
 * `completed` — история, `all` — все (счётчики на «Обзоре»).
 */
export type OrderStatusFilter = 'new' | 'completed' | 'all';

/** Параметры GET /api/orders (админка, Bearer). */
export interface OrdersQuery {
  status?: OrderStatusFilter;
  q?: string;
  limit?: number;
}

/* ----------------------------- витрина (герой) ---------------------------- */

/** Тело POST/PUT /api/storefront-cards: поля карточки (id назначает сервер). */
export type StorefrontCardInput = Omit<StorefrontCard, 'id' | 'digits' | 'updatedAt'>;

export type ApiStorefrontCard = StorefrontCard;

/* ------------------------------- категории -------------------------------- */

export type ApiCategory = Category;

/** Тело POST /api/categories. */
export interface CategoryInput {
  name: string;
}

/* --------------------------------- сессия -------------------------------- */

export interface LoginRequest {
  password: string;
}

/** POST /api/auth/login → { token, expiresAt, admin: { login } } */
export interface LoginResponse {
  token: string;
  /** ISO-строка окончания сессии. */
  expiresAt: string;
  admin: { login: string };
}

/** GET /api/auth/me → { admin, expiresAt } */
export interface MeResponse {
  admin: { login: string };
  expiresAt: string | null;
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
}

/** POST /api/auth/change-password: сервер отзывает старые токены и выдаёт новый. */
export interface ChangePasswordResponse {
  ok: true;
  token: string;
  expiresAt: string;
}

/** Ответ на удаление/выход. */
export interface MutationOk {
  ok: true;
  [key: string]: unknown;
}

/* -------------------------------- утилиты -------------------------------- */

/** Теги кэша RTK Query: коллекции + списки. */
export const TAGS = {
  numbers: 'NumberList',
  tariffs: 'TariffList',
  orders: 'OrderList',
  storefrontCards: 'StorefrontCardList',
  categories: 'CategoryList',
  session: 'Session',
} as const;

export type ApiTag = (typeof TAGS)[keyof typeof TAGS] | 'Number' | 'Tariff' | 'Order';
