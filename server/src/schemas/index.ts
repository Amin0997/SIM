import { z } from 'zod';
import type { ZodType } from 'zod';
import {
  DELIVERY_METHODS,
  PREFERRED_CONTACTS,
  type PhoneNumber,
} from '../types.js';
import { normalizeDigits } from '../lib/pricing.js';
import { ApiError } from '../lib/errors.js';

/**
 * Единая точка валидации: любая ошибка zod превращается в ApiError(400,
 * VALIDATION_ERROR) с человекочитаемым details[]. Роуты вызывают только
 * validate(schema, data) — это гарантирует единый формат ошибок.
 */
export function validate<T extends ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw ApiError.validation(result.error as unknown as import('zod').ZodError);
  return result.data;
}

/**
 * PATCH: тело обязано содержать хотя бы одно допустимое поле.
 * Проверяем по СЫРОМУ телу (а не по результату парсинга): zod v4 может
 * вернуть пустой объект из .partial(), поэтому признаки считаем сами.
 * `defaults` — поля со значением по умолчанию (например active: true), которые
 * сами по себе не являются изменением и не считаются «полем для патча».
 */
export function validatePatch<T extends ZodType>(
  schema: T,
  data: unknown,
  options: { allowed: readonly string[]; defaults?: readonly string[] },
): z.output<T> {
  const raw = typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  const meaningful = Object.keys(raw).filter(
    (key) => options.allowed.includes(key) && !(options.defaults ?? []).includes(key) && raw[key] !== undefined,
  );
  if (meaningful.length === 0) {
    throw ApiError.badRequest('Передайте хотя бы одно поле для изменения', [
      { path: 'body', message: `Допустимые поля: ${options.allowed.join(', ')}` },
    ]);
  }
  return validate(schema, data);
}

/**
 * Zod-схемы API.
 *
 * Поля format/formats нигде не принимаются и не отдаются: любой номер и любой
 * тариф доступен и как eSIM, и в салоне МегаФона. Неизвестные ключи в теле
 * запроса отклоняются (400) — это ловит «старый» клиент, который ещё шлёт format.
 */

const trimmed = (min: number, max: number, label: string) =>
  z.string({ error: `${label}: укажите значение` }).trim().min(min, `${label}: слишком короткое значение`).max(max, `${label}: слишком длинное значение`);

const money = (label: string) =>
  z
    .number({ error: `${label}: должно быть числом` })
    .int(`${label}: целое число рублей`)
    .min(0, `${label}: не может быть отрицательным`)
    .max(10_000_000, `${label}: слишком большая сумма`);

const boolFromQuery = z
  .enum(['true', 'false', '1', '0'])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true' || value === '1'));

/** Категория номера — название из справочника (см. /api/categories). */
const categoryNameSchema = z
  .string({ error: 'Категория: выберите категорию' })
  .trim()
  .min(1, 'Категория: выберите категорию')
  .max(40, 'Категория: не длиннее 40 символов');

const tagsSchema = z
  .union([z.array(z.string()), z.string()])
  .transform((value) => (typeof value === 'string' ? value.split(',') : value))
  .pipe(z.array(z.string().trim().max(40)).max(20, 'Не больше 20 тегов'))
  .transform((tags) => tags.map((tag) => tag.trim()).filter(Boolean));

// ---------------------------------------------------------------------------
// PhoneNumber
// ---------------------------------------------------------------------------

const numberFieldsSchema = z.strictObject({
  /** Номер в любом виде: '+7 925 999-99-99', '9259999999', '89259999999'. */
  number: z
    .string({ error: 'Номер: укажите номер' })
    .transform(normalizeDigits)
    .refine((digits) => /^\d{10}$/.test(digits), 'Номер должен содержать 10 цифр после +7 (например +7 925 999-99-99)'),
  basePrice: money('Базовая цена'),
  discountPercent: z
    .number({ error: 'Скидка: должно быть числом' })
    .int('Скидка: целое число процентов')
    .min(0, 'Скидка: не может быть отрицательной')
    .max(90, 'Скидка: не больше 90%')
    .optional(),
  /** Ручная цена перекрывает basePrice и скидку. null — не задана. */
  manualPrice: z.union([money('Ручная цена'), z.null()]).optional(),
  category: categoryNameSchema,
  tags: tagsSchema.optional(),
  description: z.string().trim().max(600, 'Описание: не больше 600 символов').optional(),
  /**
   * Бейдж «популярный номер недели». Необязателен: при создании по умолчанию
   * false (дефолт применяется в applyNumberDefaults, а не в схеме — иначе PATCH
   * молча сбрасывал бы флаг).
   */
  popular: z.boolean({ error: 'popular: должно быть boolean' }).optional(),
  active: z.boolean({ error: 'active: должно быть boolean' }).optional(),
  /** Необязательный явный id (slug). Если не задан — генерируется из номера. */
  id: z.string().trim().min(2).max(60).optional(),
});

/**
 * ВАЖНО: `default()` в zod v4 сохраняется и после `.partial()`, поэтому любая
 * «навязанная» в схеме дефолтом непереданная опция (например active: true)
 * в PATCH молча перезапишет поле. Значения по умолчанию применяем ТОЛЬКО при
 * создании — в мапперах ниже, а не в схеме.
 */
export const numberCreateSchema = numberFieldsSchema;

/** Патч номера: все поля необязательны, пустое тело — 400 (см. validatePatch). */
export const numberUpdateSchema = numberFieldsSchema.partial();

export interface NumberCreate {
  number: string;
  basePrice: number;
  discountPercent: number;
  manualPrice: number | null;
  category: PhoneNumber['category'];
  tags: string[];
  description?: string;
  popular: boolean;
  active: boolean;
  id?: string;
}

/** Применяет дефолты создания номера (они не живут в zod-схеме). */
export function applyNumberDefaults(input: z.infer<typeof numberCreateSchema>): NumberCreate {
  return {
    number: input.number,
    basePrice: input.basePrice,
    discountPercent: input.discountPercent ?? 0,
    manualPrice: input.manualPrice ?? null,
    category: input.category as PhoneNumber['category'],
    tags: input.tags ?? [],
    ...(input.description !== undefined ? { description: input.description } : {}),
    popular: input.popular ?? false,
    active: input.active ?? true,
    ...(input.id !== undefined ? { id: input.id } : {}),
  };
}

export const numbersQuerySchema = z.object({
  /** Фильтр активности: без параметра — все номера (витрина передаёт active=true). */
  active: boolFromQuery,
  category: z.string().trim().max(40).optional(),
  /** Поиск по цифрам: '777', '7777', '+7 925 999'. */
  q: z.string().trim().max(30).optional(),
  sort: z.enum(['price-asc', 'price-desc', 'newest', 'oldest', 'discount-desc']).optional(),
});

// ---------------------------------------------------------------------------
// Tariff
// ---------------------------------------------------------------------------

const tariffPackageSchema = z.strictObject({
  id: z.string().trim().min(1).max(60).optional(),
  title: trimmed(1, 80, 'Пакет'),
  internetGb: z.union([
    z.literal('Безлимит'),
    z.number({ error: 'Интернет: число ГБ или «Безлимит»' }).int('Интернет: целое число ГБ').min(0, 'Интернет: не может быть отрицательным'),
  ]),
  minutes: z.union([
    z.literal('Безлимит'),
    z.number({ error: 'Минуты: число минут или «Безлимит»' }).int('Минуты: целое число минут').min(0, 'Минуты: не могут быть отрицательными'),
  ]),
  /** СМС: число или «Безлимит». Необязательно — старые клиенты получают 0. */
  sms: z
    .union([
      z.literal('Безлимит'),
      z.number({ error: 'СМС: число СМС или «Безлимит»' }).int('СМС: целое число').min(0, 'СМС: не могут быть отрицательными'),
    ])
    .optional(),
  socialUnlimited: z.boolean({ error: 'socialUnlimited: должно быть boolean' }).optional(),
  priceAddon: money('Доплата за пакет').optional(),
});

const tariffCategorySchema = z.enum(['calls', 'internet', 'devices'], {
  error: 'Категория тарифа: допустимы calls, internet, devices',
});

const tariffFieldsSchema = z.strictObject({
  name: trimmed(1, 80, 'Название тарифа'),
  price: money('Цена тарифа'),
  /** Старая цена для зачёркивания; null — скидки нет. */
  oldPrice: z.union([money('Старая цена'), z.null()]).optional(),
  description: z.string({ error: 'Описание: укажите текст' }).trim().max(1200, 'Описание: не больше 1200 символов').optional(),
  packages: z.array(tariffPackageSchema).max(20, 'Не больше 20 пакетов'),
  /** Категории для фильтров витрины (можно несколько). */
  categories: z.array(tariffCategorySchema).max(3, 'Не больше 3 категорий').optional(),
  /** Бейдж «хит». Не является способом сортировки. */
  popular: z.boolean({ error: 'popular: должно быть boolean' }).optional(),
  active: z.boolean({ error: 'active: должно быть boolean' }).optional(),
  id: z.string().trim().min(2).max(60).optional(),
});

export const tariffCreateSchema = tariffFieldsSchema.extend({
  packages: z.array(tariffPackageSchema).min(1, 'У тарифа должен быть хотя бы один пакет'),
});

/** Патч тарифа: все поля необязательны, пустое тело — 400 (см. validatePatch). */
export const tariffUpdateSchema = tariffFieldsSchema.partial();

export interface TariffCreate {
  name: string;
  price: number;
  oldPrice: number | null;
  description: string;
  packages: z.infer<typeof tariffPackageSchema>[];
  categories: z.infer<typeof tariffCategorySchema>[];
  popular: boolean;
  active: boolean;
  id?: string;
}

/** Применяет дефолты создания тарифа (в схеме их нет — см. комментарий у номера). */
export function applyTariffDefaults(input: z.infer<typeof tariffCreateSchema>): TariffCreate {
  return {
    name: input.name,
    price: input.price,
    oldPrice: input.oldPrice ?? null,
    description: input.description ?? '',
    packages: input.packages,
    categories: input.categories ? [...new Set(input.categories)] : [],
    popular: input.popular ?? false,
    active: input.active ?? true,
    ...(input.id !== undefined ? { id: input.id } : {}),
  };
}

export const tariffsQuerySchema = z.object({
  active: boolFromQuery,
  /** Фильтр по бейджу «хит» (это не сортировка). */
  popular: boolFromQuery,
  q: z.string().trim().max(60).optional(),
  sort: z.enum(['cheap', 'expensive', 'newest', 'oldest']).optional(),
});

/**
 * РФ-телефон: '+'/цифры/разделители, ровно 11 цифр (после нормализации
 * отбрасывается ведущая 7/8). Проверяем ДО transform — в zod v4 refine,
 * стоящий после transform, получает уже трансформированное значение.
 */
const phoneSchema = z
  .string({ error: 'Телефон: укажите номер' })
  .trim()
  .regex(/^[+\d][\d\s\-()]*$/, 'Телефон: только цифры, пробелы, «+», «-» и скобки')
  .refine((value) => /^[78]\d{10}$/.test(value.replace(/\D/g, '')), 'Телефон: формат +7 999 123-45-67')
  .transform(normalizeDigits);

// ---------------------------------------------------------------------------
// Categories (справочник категорий номеров, админка)
// ---------------------------------------------------------------------------

/** POST /api/categories: название категории (уникальное, без учёта регистра). */
export const categoryCreateSchema = z.strictObject({
  name: z
    .string({ error: 'Название категории: укажите название' })
    .trim()
    .min(2, 'Название категории — минимум 2 символа')
    .max(40, 'Название категории: не больше 40 символов'),
});

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;

// ---------------------------------------------------------------------------
// Storefront cards (главная страница, раздел админки «Витрина»)
// ---------------------------------------------------------------------------

/**
 * Тело POST/PUT /api/storefront-cards — карточка-плашка на главной.
 * Все поля обязательны (это полная замена), номер нормализуется до 10 цифр.
 * tariffPrice: null — цену не показывать; tariffName: '' — строку тарифа скрыть.
 */
export const storefrontCardSchema = z.strictObject({
  /** Порядок в карусели (0 — первая карточка). */
  sortOrder: z
    .number({ error: 'sortOrder: должно быть числом' })
    .int('sortOrder: целое число')
    .min(0, 'sortOrder: не может быть отрицательным')
    .max(999, 'sortOrder: слишком большое значение')
    .optional(),
  number: z
    .string({ error: 'Номер: укажите номер' })
    .transform(normalizeDigits)
    .refine(
      (digits) => /^\d{10}$/.test(digits),
      'Номер должен содержать 10 цифр после +7 (например +7 999 777-77-77)',
    ),
  tariffName: z
    .string({ error: 'Тариф: укажите название' })
    .trim()
    .max(80, 'Название тарифа: не больше 80 символов'),
  tariffPrice: z.union([money('Цена тарифа'), z.null()]),
  internetGb: z
    .number({ error: 'Интернет: укажите ГБ' })
    .int('Интернет: целое число ГБ')
    .min(0, 'Интернет: не может быть отрицательным')
    .max(100_000, 'Интернет: слишком большое значение'),
  internetUnlimited: z.boolean({ error: 'internetUnlimited: должно быть boolean' }),
  minutes: z
    .number({ error: 'Минуты: укажите количество' })
    .int('Минуты: целое число')
    .min(0, 'Минуты: не могут быть отрицательными')
    .max(100_000, 'Минуты: слишком большое значение'),
  minutesUnlimited: z.boolean({ error: 'minutesUnlimited: должно быть boolean' }),
  sms: z
    .number({ error: 'СМС: укажите количество' })
    .int('СМС: целое число')
    .min(0, 'СМС: не могут быть отрицательными')
    .max(100_000, 'СМС: слишком большое значение'),
  smsUnlimited: z.boolean({ error: 'smsUnlimited: должно быть boolean' }),
  socialUnlimited: z.boolean({ error: 'socialUnlimited: должно быть boolean' }),
  active: z.boolean({ error: 'active: должно быть boolean' }),
});

export type StorefrontCardInput = z.infer<typeof storefrontCardSchema>;

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const orderItemInputSchema = z.strictObject({
  kind: z.enum(['number', 'tariff'], { error: 'kind: number или tariff' }),
  id: trimmed(1, 80, 'id позиции'),
  qty: z.number({ error: 'qty: должно быть числом' }).int('qty: целое число').min(1, 'qty: не меньше 1').max(10, 'qty: не больше 10'),
});

/**
 * Заказ из витрины. Цены и итог клиент НЕ передаёт — сервер считает их сам
 * по актуальным данным (защита от подмены суммы).
 */
export const orderCreateSchema = z.strictObject({
  customer: z.strictObject({
    name: trimmed(1, 120, 'Имя'),
    phone: phoneSchema,
    email: z
      .string({ error: 'E-mail: укажите адрес' })
      .trim()
      .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value), 'E-mail: некорректный адрес'),
    delivery: z.enum(DELIVERY_METHODS as unknown as [string, ...string[]], {
      error: 'Способ получения: eSIM или салон',
    }),
    city: trimmed(1, 80, 'Город'),
    /**
     * Предпочитаемый канал связи. Необязателен: дефолт 'call' применяется при
     * создании заказа (см. routes/orders.ts), а не в схеме — иначе PATCH-схемы
     * молча навязывали бы дефолт (см. комментарий у numberFieldsSchema).
     */
    preferredContact: z
      .enum(PREFERRED_CONTACTS as unknown as [string, ...string[]], {
        error: `Способ связи должен быть одним из: ${PREFERRED_CONTACTS.join(', ')}`,
      })
      .optional(),
  }),
  items: z.array(orderItemInputSchema).min(1, 'Корзина пуста').max(30, 'Слишком много позиций в заказе'),
});

/** Фильтр списка заказов админки: новые, завершённые или все. */
export const ORDER_STATUS_FILTERS = ['new', 'completed', 'all'] as const;

export type OrderStatusFilter = (typeof ORDER_STATUS_FILTERS)[number];

const orderStatusFilterSchema = z.enum(ORDER_STATUS_FILTERS as unknown as [string, ...string[]], {
  error: `status должен быть одним из: ${ORDER_STATUS_FILTERS.join(', ')}`,
});

/** Параметры GET /api/orders (админка). */
export const ordersQuerySchema = z.object({
  status: orderStatusFilterSchema.optional(),
  /** Поиск по id заказа, имени, телефону и e-mail покупателя. */
  q: z.string().trim().max(60, 'q: слишком длинный запрос').optional(),
  limit: z.coerce
    .number({ error: 'limit: должно быть числом' })
    .int('limit: целое число')
    .positive('limit: должно быть положительным числом')
    .max(500, 'limit: не больше 500')
    .optional(),
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.strictObject({
  password: z.string({ error: 'Пароль: укажите пароль' }).min(1, 'Пароль не может быть пустым').max(200),
});

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().max(200).optional(),
  newPassword: z
    .string({ error: 'Новый пароль: укажите пароль' })
    .min(4, 'Новый пароль: не короче 4 символов')
    .max(200, 'Новый пароль: слишком длинный'),
});

/** Допустимые поля для PATCH /api/numbers/:id. */
export const NUMBER_PATCH_FIELDS = [
  'id',
  'number',
  'basePrice',
  'discountPercent',
  'manualPrice',
  'category',
  'tags',
  'description',
  'popular',
  'active',
] as const;

/** Допустимые поля для PATCH /api/tariffs/:id. */
export const TARIFF_PATCH_FIELDS = [
  'id',
  'name',
  'price',
  'oldPrice',
  'description',
  'packages',
  'categories',
  'popular',
  'active',
] as const;

export type NumberCreateInput = z.infer<typeof numberCreateSchema>;
export type NumberUpdateInput = z.infer<typeof numberUpdateSchema>;
export type NumbersQuery = z.infer<typeof numbersQuerySchema>;
export type TariffCreateInput = z.infer<typeof tariffCreateSchema>;
export type TariffUpdateInput = z.infer<typeof tariffUpdateSchema>;
export type TariffsQuery = z.infer<typeof tariffsQuerySchema>;
export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type OrdersQuery = z.infer<typeof ordersQuerySchema>;
