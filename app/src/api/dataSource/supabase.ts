/**
 * Supabase-реализация источника данных (production: GitHub Pages + Supabase).
 *
 * Контракт БД делает параллельный агент в `../supabase/migrations`:
 *  - таблицы в snake_case: `numbers`, `tariffs`, `tariff_packages`, `orders`,
 *    `order_items`; `numbers.final_price` — GENERATED-колонка, её не пишем;
 *  - чтение каталога доступно anon только для `active`-строк (RLS), всё
 *    остальное — только администратору из `admin_users`;
 *  - заказ создаётся RPC `create_order(payload jsonb)`, завершение —
 *    `complete_order(order_id text)`; цены/итог считает БД;
 *  - авторизация — Supabase Auth (`signInWithPassword`), сессию persит
 *    supabase-js (`persistSession: true`).
 *
 * Слой маппит snake_case ↔ camelCase, поэтому наружу (RTK Query, UI) отдаются
 * те же доменные типы, что и REST-реализация.
 */

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import {
  ADMIN_EMAIL,
  IS_SUPABASE_MODE,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from '@/api/config';
import { ApiError } from '@/api/client';
import { writeSessionToken } from '@/api/session';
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
  TariffPackageInput,
  TariffPatch,
} from '@/api/types';
import type { CustomerInfo, OrderItem, TariffCategory, TariffPackage } from '@/types';
import { TARIFF_CATEGORIES } from '@/types';
import { createId, digitsFromPhone, formatPhoneDigits } from '@/lib/utils';
import type { CatalogFilter, DataSource, HealthResponse } from './types';

/* ------------------------------- окружение ------------------------------- */

/** Сеть до Supabase (fetch отклонился, status 0). */
const SUPABASE_NETWORK_MESSAGE =
  'Не удалось связаться с Supabase. Проверьте подключение к интернету и повторите.';

/** Клиент создаётся лениво: в REST-режиме Supabase-переменных нет и клиент не нужен. */
let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!IS_SUPABASE_MODE) {
    throw new Error(
      'Supabase не настроен: задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY при сборке.',
    );
  }
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // Сессия админа переживает перезагрузку страницы (localStorage) и
        // автоматически обновляется по refresh-токену.
        persistSession: true,
        autoRefreshToken: true,
        // Магических ссылок/OAuth на сайте нет — только пароль.
        detectSessionInUrl: false,
      },
    });
  }
  return supabaseClient;
}

/* --------------------------------- ошибки -------------------------------- */

/** Общий вид ошибки supabase-js (PostgREST и Auth структурно совместимы). */
interface SupabaseErrorLike {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

/** RPC `create_order`/`complete_order` кидают машинный код в `message`. */
const RPC_ERRORS: Record<string, { status: number; code: string; message: string }> = {
  invalid_payload: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректные данные заказа' },
  invalid_customer: { status: 400, code: 'VALIDATION_ERROR', message: 'Проверьте контактные данные' },
  invalid_items: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректный состав заказа' },
  empty_cart: { status: 400, code: 'VALIDATION_ERROR', message: 'Корзина пуста' },
  too_many_items: { status: 400, code: 'VALIDATION_ERROR', message: 'Слишком много позиций в заказе' },
  invalid_item: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректная позиция заказа' },
  invalid_item_kind: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректный тип позиции заказа' },
  invalid_item_id: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректный id позиции заказа' },
  invalid_qty: { status: 400, code: 'VALIDATION_ERROR', message: 'Некорректное количество' },
  number_qty_invalid: {
    status: 400,
    code: 'VALIDATION_ERROR',
    message: 'Один номер можно купить только в одном экземпляре',
  },
  duplicate_number: {
    status: 409,
    code: 'CONFLICT',
    message: 'Один номер можно купить только в одном экземпляре',
  },
  number_not_found: { status: 404, code: 'NOT_FOUND', message: 'Номер не найден — уберите его из корзины' },
  tariff_not_found: { status: 404, code: 'NOT_FOUND', message: 'Тариф не найден — уберите его из корзины' },
  number_inactive: {
    status: 409,
    code: 'CONFLICT',
    message: 'Номер снят с продажи — уберите его из корзины',
  },
  tariff_inactive: {
    status: 409,
    code: 'CONFLICT',
    message: 'Тариф снят с продажи — уберите его из корзины',
  },
  not_authenticated: { status: 401, code: 'UNAUTHORIZED', message: 'Требуется вход в админ-панель' },
  not_admin: {
    status: 403,
    code: 'FORBIDDEN',
    message: 'Недостаточно прав: нужна учётная запись администратора',
  },
  order_not_found: { status: 404, code: 'NOT_FOUND', message: 'Заказ не найден' },
  already_completed: { status: 409, code: 'CONFLICT', message: 'Заказ уже завершён' },
};

function isNetworkFailure(error: SupabaseErrorLike): boolean {
  const message = error.message ?? '';
  return (
    error.status === 0 ||
    /failed to fetch|networkerror|network error|load failed|fetch failed/i.test(message)
  );
}

function networkError(): ApiError {
  return new ApiError(0, 'NETWORK_ERROR', SUPABASE_NETWORK_MESSAGE);
}

function unauthorized(message = 'Требуется вход в админ-панель'): ApiError {
  return new ApiError(401, 'UNAUTHORIZED', message);
}

/** Ошибка Supabase → доменная `ApiError` (её же потом покажет UI). */
function toApiError(error: SupabaseErrorLike): ApiError {
  if (isNetworkFailure(error)) return networkError();

  const message = (error.message ?? '').trim();
  const rpcError = RPC_ERRORS[message];
  if (rpcError) return new ApiError(rpcError.status, rpcError.code, rpcError.message);

  switch (error.code) {
    case '23505':
      return new ApiError(409, 'CONFLICT', 'Такая запись уже существует');
    case '23514':
    case '23502':
    case '22P02':
      return new ApiError(400, 'VALIDATION_ERROR', message || 'Некорректные данные');
    case '23503':
      return new ApiError(400, 'VALIDATION_ERROR', 'Связанная запись не найдена');
    case '42501':
      return new ApiError(403, 'FORBIDDEN', 'Недостаточно прав: нужна учётная запись администратора');
    case 'PGRST116':
      return new ApiError(404, 'NOT_FOUND', 'Запись не найдена');
    default:
      break;
  }

  if (/jwt|not authenticated/i.test(message)) return unauthorized();
  if (error.status !== undefined && error.status >= 400) {
    return new ApiError(error.status, error.code ?? 'SUPABASE_ERROR', message || 'Ошибка Supabase');
  }
  return new ApiError(500, error.code ?? 'SUPABASE_ERROR', message || 'Ошибка Supabase');
}

/** Ошибка Supabase Auth при входе/смене пароля. Неверные данные — понятный текст. */
function mapAuthError(error: SupabaseErrorLike, fallback = 'Не удалось выполнить запрос'): ApiError {
  if (isNetworkFailure(error)) return networkError();
  const message = (error.message ?? '').trim();
  if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return new ApiError(401, 'INVALID_CREDENTIALS', 'Неверный пароль');
  }
  if (/email not confirmed/i.test(message)) {
    return new ApiError(401, 'UNAUTHORIZED', 'Email администратора не подтверждён в Supabase');
  }
  if (/user not found/i.test(message)) {
    return new ApiError(401, 'INVALID_CREDENTIALS', 'Неверный пароль');
  }
  if (/should be at least|weak.?password/i.test(message)) {
    return new ApiError(400, 'VALIDATION_ERROR', 'Пароль слишком простой: минимум 6 символов');
  }
  if (error.status !== undefined && error.status >= 400) {
    return new ApiError(error.status, error.code ?? 'AUTH_ERROR', message || fallback);
  }
  return new ApiError(500, error.code ?? 'AUTH_ERROR', message || fallback);
}

/** Прерванный запрос ведёт себя как AbortError у fetch (RTK Query его учитывает). */
function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Запрос отменён', 'AbortError');
}

/* ---------------------------------- сессия -------------------------------- */

function sessionExpiresAt(session: Session): string | null {
  return session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null;
}

async function loadSession(): Promise<Session | null> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw mapAuthError(error);
  return data.session;
}

/** Для админских операций: без сессии — 401 (стор разлогинит админку). */
async function requireSession(): Promise<Session> {
  const session = await loadSession();
  if (!session) throw unauthorized();
  return session;
}

/** Проверка «эта учётная запись — администратор» (RLS-политики опираются на ту же функцию). */
async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await getSupabaseClient().rpc('is_admin');
  if (error) throw toApiError(error);
  return data === true;
}

/* -------------------------------- маппинг -------------------------------- */

interface NumberRow {
  id: string;
  number: string;
  digits: string;
  suffix: string;
  base_price: number;
  discount_percent: number;
  manual_price: number | null;
  final_price: number;
  category: ApiNumber['category'];
  tags: string[] | null;
  description: string | null;
  popular: boolean;
  active: boolean;
  created_at: string;
}

function toApiNumber(row: NumberRow): ApiNumber {
  return {
    id: row.id,
    number: row.number,
    digits: row.digits,
    suffix: row.suffix,
    basePrice: row.base_price,
    discountPercent: row.discount_percent,
    manualPrice: row.manual_price,
    category: row.category,
    tags: row.tags ?? [],
    ...(row.description !== null && row.description !== ''
      ? { description: row.description }
      : {}),
    // Колонка numbers.popular (миграция 20261201090000_number_popular.sql).
    popular: Boolean(row.popular),
    active: row.active,
    createdAt: row.created_at,
    // GENERATED-колонка: цена со скидкой/manualPrice посчитана в БД.
    finalPrice: row.final_price,
  };
}

interface TariffPackageRow {
  id: string;
  tariff_id: string;
  title: string;
  internet_gb: number | null;
  minutes: number | null;
  sms: number | null;
  social_unlimited: boolean;
  price_addon: number | null;
  sort_order: number;
}

interface TariffRow {
  id: string;
  name: string;
  price: number;
  old_price: number | null;
  description: string | null;
  categories?: string[] | null;
  popular: boolean;
  active: boolean;
  created_at: string;
  tariff_packages?: TariffPackageRow[] | null;
}

const VALID_TARIFF_CATEGORIES = new Set<string>(TARIFF_CATEGORIES);

function normalizeTariffCategories(raw: readonly string[] | null | undefined): TariffCategory[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<TariffCategory>();
  for (const item of raw) {
    if (VALID_TARIFF_CATEGORIES.has(item)) {
      seen.add(item as TariffCategory);
    }
  }
  return TARIFF_CATEGORIES.filter((category) => seen.has(category));
}

/** Вложенный select тарифов вместе с пакетами. */
const TARIFF_SELECT = '*, tariff_packages(*)';

function toTariffPackage(row: TariffPackageRow): TariffPackage {
  return {
    id: row.id,
    title: row.title,
    // NULL в БД = «Безлимит» (как в REST-модели).
    internetGb: row.internet_gb === null ? 'Безлимит' : row.internet_gb,
    minutes: row.minutes === null ? 'Безлимит' : row.minutes,
    sms: row.sms === null ? 'Безлимит' : row.sms,
    socialUnlimited: Boolean(row.social_unlimited),
    ...(row.price_addon !== null && row.price_addon > 0 ? { priceAddon: row.price_addon } : {}),
  };
}

function inferUnmigratedCategories(name: string, packages: TariffPackage[]): TariffCategory[] {
  const lower = name.toLowerCase();
  const main = packages[0];
  const gb = main?.internetGb ?? null;
  const minutes = main?.minutes ?? null;
  const uses = new Set<TariffCategory>();

  if (/роутер|планшет|детск|устройств|модем/.test(lower)) uses.add('devices');
  if (gb === 'Безлимит' || (typeof gb === 'number' && gb >= 30)) uses.add('internet');
  if (minutes === 'Безлимит' || (typeof minutes === 'number' && minutes >= 800)) {
    uses.add('calls');
  }
  if (uses.size === 0) uses.add('calls');
  return TARIFF_CATEGORIES.filter((category) => uses.has(category));
}

function toApiTariff(row: TariffRow): ApiTariff {
  const packages = [...(row.tariff_packages ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
    .map(toTariffPackage);
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    oldPrice: row.old_price,
    description: row.description ?? '',
    packages,
    // Если миграция `tariffs.categories` ещё не применена, PostgREST не вернёт
    // ключ `categories` — временно подставляем фоллбэк, чтобы фильтры не пустели.
    categories:
      row.categories === undefined
        ? inferUnmigratedCategories(row.name, packages)
        : normalizeTariffCategories(row.categories),
    popular: Boolean(row.popular),
    active: Boolean(row.active),
    createdAt: row.created_at,
  };
}

/** Пакет из формы админки → строка `tariff_packages`. */
function toTariffPackageRow(
  tariffId: string,
  pkg: TariffPackageInput,
  index: number,
): Omit<TariffPackageRow, 'tariff_id'> & { tariff_id: string } {
  const fallbackId = `${tariffId}-pkg${index + 1}`;
  return {
    id: pkg.id && pkg.id.trim() !== '' ? pkg.id : fallbackId,
    tariff_id: tariffId,
    title: pkg.title,
    internet_gb: pkg.internetGb === 'Безлимит' ? null : pkg.internetGb,
    minutes: pkg.minutes === 'Безлимит' ? null : pkg.minutes,
    sms: pkg.sms === 'Безлимит' ? null : (pkg.sms ?? 0),
    social_unlimited: pkg.socialUnlimited ?? false,
    price_addon: pkg.priceAddon ?? 0,
    sort_order: index,
  };
}

interface CustomerInfoRow {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  delivery?: unknown;
  city?: unknown;
  preferredContact?: unknown;
}

interface OrderItemRow {
  id?: number | string;
  kind?: unknown;
  ref_id?: unknown;
  title?: unknown;
  qty?: unknown;
  unit_price?: unknown;
  line_total?: unknown;
}

interface OrderRow {
  id: string;
  created_at: string;
  status: string;
  completed_at: string | null;
  total: number;
  customer: CustomerInfoRow;
  items?: OrderItemRow[] | null;
  order_items?: OrderItemRow[] | null;
}

const DELIVERY_METHODS = new Set(['eSIM', 'салон']);
const PREFERRED_CONTACTS = new Set(['whatsapp', 'telegram', 'max', 'call']);

function toCustomerInfo(customer: CustomerInfoRow): CustomerInfo {
  const delivery = typeof customer.delivery === 'string' && DELIVERY_METHODS.has(customer.delivery)
    ? (customer.delivery as CustomerInfo['delivery'])
    : 'eSIM';
  const preferredContact =
    typeof customer.preferredContact === 'string' && PREFERRED_CONTACTS.has(customer.preferredContact)
      ? (customer.preferredContact as CustomerInfo['preferredContact'])
      : 'call';
  return {
    name: typeof customer.name === 'string' ? customer.name : '',
    phone: typeof customer.phone === 'string' ? customer.phone : '',
    email: typeof customer.email === 'string' ? customer.email : '',
    delivery,
    city: typeof customer.city === 'string' ? customer.city : '',
    preferredContact,
  };
}

function toOrderItem(row: OrderItemRow): OrderItem {
  const kind = row.kind === 'tariff' ? 'tariff' : 'number';
  return {
    kind,
    // В `order_items` id товара лежит в ref_id, а `id` — identity строки.
    id: typeof row.ref_id === 'string' ? row.ref_id : String(row.ref_id ?? ''),
    qty: Number(row.qty ?? 1),
    title: typeof row.title === 'string' ? row.title : '',
    unitPrice: Number(row.unit_price ?? 0),
    lineTotal: Number(row.line_total ?? 0),
  };
}

/** Строка orders (select с join) или jsonb-ответ RPC → доменный Order. */
function toApiOrder(row: OrderRow): ApiOrder {
  const rawItems = [...(row.items ?? row.order_items ?? [])].sort((a, b) => {
    const left = Number(a.id);
    const right = Number(b.id);
    if (Number.isNaN(left) || Number.isNaN(right)) return 0;
    return left - right;
  });
  return {
    id: row.id,
    createdAt: row.created_at,
    items: rawItems.map(toOrderItem),
    total: Number(row.total ?? 0),
    customer: toCustomerInfo(row.customer),
    status: row.status === 'completed' ? 'completed' : 'new',
    completedAt: row.completed_at ?? null,
  };
}

/** Строка карточки-витрины (таблица storefront_card, много строк). */
interface StorefrontCardRow {
  id: string;
  sort_order: number;
  number: string;
  tariff_name: string;
  tariff_price: number | null;
  internet_gb: number;
  internet_unlimited: boolean;
  minutes: number;
  minutes_unlimited: boolean;
  sms: number;
  sms_unlimited: boolean;
  social_unlimited: boolean;
  active: boolean;
  updated_at: string;
}

/** Строка справочника категорий. */
interface CategoryRow {
  id: string;
  name: string;
  created_at: string;
}

function toApiStorefrontCard(row: StorefrontCardRow): ApiStorefrontCard {
  return {
    id: row.id,
    sortOrder: Number(row.sort_order ?? 0),
    number: row.number,
    digits: digitsFromPhone(row.number),
    tariffName: row.tariff_name ?? '',
    tariffPrice: row.tariff_price,
    internetGb: Number(row.internet_gb ?? 0),
    internetUnlimited: Boolean(row.internet_unlimited),
    minutes: Number(row.minutes ?? 0),
    minutesUnlimited: Boolean(row.minutes_unlimited),
    sms: Number(row.sms ?? 0),
    smsUnlimited: Boolean(row.sms_unlimited),
    socialUnlimited: Boolean(row.social_unlimited),
    active: Boolean(row.active),
    updatedAt: row.updated_at,
  };
}

function toApiCategory(row: CategoryRow): ApiCategory {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}

/** Поля формы карточки → строка storefront_card (без id/updated_at). */
function toStorefrontCardRow(input: StorefrontCardInput) {
  const digits = normalizeDigitsOrThrow(input.number);
  return {
    number: formatPhoneDigits(digits),
    tariff_name: input.tariffName.trim(),
    tariff_price:
      input.tariffPrice === null ? null : Math.max(0, Math.round(input.tariffPrice)),
    internet_gb: Math.max(0, Math.round(input.internetGb)),
    internet_unlimited: input.internetUnlimited,
    minutes: Math.max(0, Math.round(input.minutes)),
    minutes_unlimited: input.minutesUnlimited,
    sms: Math.max(0, Math.round(input.sms)),
    sms_unlimited: input.smsUnlimited,
    social_unlimited: input.socialUnlimited,
    active: input.active,
    updated_at: new Date().toISOString(),
  };
}

/* ------------------------------- хелперы БД ------------------------------- */

function normalizeDigitsOrThrow(number: string): string {
  const digits = digitsFromPhone(number);
  if (!/^\d{10}$/.test(digits)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Номер должен содержать 10 цифр после +7 (например, +7 925 999-99-99)',
      [{ path: 'number', message: 'Номер должен содержать 10 цифр' }],
    );
  }
  return digits;
}

function notFound(message: string): ApiError {
  return new ApiError(404, 'NOT_FOUND', message);
}

/** Уникальные конфликты номеров превращаем в понятные сообщения полей формы. */
function mapNumberError(error: SupabaseErrorLike): ApiError {
  if (error.code === '23505') {
    const message = error.message ?? '';
    if (/digits|number/i.test(message)) {
      return new ApiError(409, 'CONFLICT', 'Номер уже есть в каталоге', [
        { path: 'number', message: 'Дубликат номера' },
      ]);
    }
  }
  // FK numbers.category → categories.name: категория не заведена.
  if (error.code === '23503' && /category/i.test(error.message ?? '')) {
    return new ApiError(
      400,
      'VALIDATION_ERROR',
      'Категория не найдена. Сначала добавьте её в разделе «Категории».',
      [{ path: 'category', message: 'Сначала добавьте категорию' }],
    );
  }
  return toApiError(error);
}

/** Проверка, что пакеты непустые (REST тоже требует минимум один пакет). */
function assertPackages(packages: readonly unknown[]): void {
  if (packages.length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'У тарифа должен быть хотя бы один пакет', [
      { path: 'packages', message: 'Минимум один пакет' },
    ]);
  }
}

/* ------------------------------ реализация ------------------------------- */

export const supabaseDataSource: DataSource = {
  mode: 'supabase',

  /* -------------------------------- номера -------------------------------- */
  async listNumbers(query?: CatalogFilter, options = {}): Promise<ApiNumber[]> {
    throwIfAborted(options.signal);
    let request = getSupabaseClient()
      .from('numbers')
      .select('*')
      .order('created_at', { ascending: false });
    // anon видит только active-строки по RLS; админ — все.
    if (query?.active !== undefined) request = request.eq('active', query.active);
    const { data, error } = await request;
    if (error) throw toApiError(error);
    return ((data ?? []) as NumberRow[]).map(toApiNumber);
  },

  async getNumber(id, options = {}) {
    throwIfAborted(options.signal);
    const { data, error } = await getSupabaseClient()
      .from('numbers')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Номер ${id} не найден`);
    return toApiNumber(data as NumberRow);
  },

  async createNumber(input: NumberInput): Promise<ApiNumber> {
    await requireSession();
    const digits = normalizeDigitsOrThrow(input.number);
    const row = {
      number: formatPhoneDigits(digits),
      digits,
      suffix: digits.slice(-4),
      base_price: Math.round(input.basePrice),
      discount_percent: Math.round(input.discountPercent),
      manual_price: input.manualPrice === null ? null : Math.round(input.manualPrice),
      category: input.category,
      tags: input.tags,
      description: input.description && input.description.trim() !== '' ? input.description.trim() : null,
      popular: input.popular,
      active: input.active,
    };

    // id строкой, как в REST/сидах: 'megafon-<последние 7 цифр>'. При редком
    // конфликте id (совпали последние 7 цифр) добавляем случайный суффикс.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const id =
        attempt === 0
          ? `megafon-${digits.slice(-7)}`
          : `megafon-${digits.slice(-7)}-${Math.random().toString(36).slice(2, 6)}`;
      const { data, error } = await getSupabaseClient()
        .from('numbers')
        .insert({ ...row, id })
        .select('*')
        .single();
      if (!error) return toApiNumber(data as NumberRow);
      const idConflict =
        error.code === '23505' && /numbers_pkey|\(id\)/i.test(error.message ?? '');
      if (idConflict && attempt < 2) continue;
      throw mapNumberError(error);
    }
    throw new ApiError(500, 'INTERNAL', 'Не удалось создать номер');
  },

  async updateNumber(id, changes: NumberPatch): Promise<ApiNumber> {
    await requireSession();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (changes.number !== undefined) {
      const digits = normalizeDigitsOrThrow(changes.number);
      patch.digits = digits;
      patch.number = formatPhoneDigits(digits);
      patch.suffix = digits.slice(-4);
    }
    if (changes.basePrice !== undefined) patch.base_price = Math.round(changes.basePrice);
    if (changes.discountPercent !== undefined) {
      patch.discount_percent = Math.round(changes.discountPercent);
    }
    if (changes.manualPrice !== undefined) {
      patch.manual_price =
        changes.manualPrice === null ? null : Math.round(changes.manualPrice);
    }
    if (changes.category !== undefined) patch.category = changes.category;
    if (changes.tags !== undefined) patch.tags = changes.tags;
    if (changes.description !== undefined) {
      patch.description =
        changes.description.trim() === '' ? null : changes.description.trim();
    }
    if (changes.popular !== undefined) patch.popular = changes.popular;
    if (changes.active !== undefined) patch.active = changes.active;

    const { data, error } = await getSupabaseClient()
      .from('numbers')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw mapNumberError(error);
    if (!data) throw notFound(`Номер ${id} не найден`);
    return toApiNumber(data as NumberRow);
  },

  async deleteNumber(id): Promise<MutationOk> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('numbers')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Номер ${id} не найден`);
    return { ok: true, id };
  },

  /* -------------------------------- тарифы -------------------------------- */
  async listTariffs(query?: CatalogFilter, options = {}): Promise<ApiTariff[]> {
    throwIfAborted(options.signal);
    let request = getSupabaseClient()
      .from('tariffs')
      .select(TARIFF_SELECT)
      .order('created_at', { ascending: false })
      .order('sort_order', {
        referencedTable: 'tariff_packages',
        ascending: true,
      });
    if (query?.active !== undefined) request = request.eq('active', query.active);
    const { data, error } = await request;
    if (error) throw toApiError(error);
    return ((data ?? []) as TariffRow[]).map(toApiTariff);
  },

  async getTariff(id, options = {}) {
    throwIfAborted(options.signal);
    const { data, error } = await getSupabaseClient()
      .from('tariffs')
      .select(TARIFF_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Тариф ${id} не найден`);
    return toApiTariff(data as TariffRow);
  },

  async createTariff(input: TariffInput): Promise<ApiTariff> {
    await requireSession();
    assertPackages(input.packages);
    const supabase = getSupabaseClient();
    const id = createId('tariff');
    const { error: tariffError } = await supabase.from('tariffs').insert({
      id,
      name: input.name.trim(),
      price: Math.round(input.price),
      old_price: input.oldPrice === null ? null : Math.round(input.oldPrice),
      description: input.description.trim(),
      categories: normalizeTariffCategories(input.categories),
      popular: input.popular,
      active: input.active,
    });
    if (tariffError) throw toApiError(tariffError);

    const { error: packagesError } = await supabase
      .from('tariff_packages')
      .insert(input.packages.map((pkg, index) => toTariffPackageRow(id, pkg, index)));
    if (packagesError) {
      // Транзакций у supabase-js нет — убираем «полутариф» вручную.
      await supabase.from('tariffs').delete().eq('id', id).then(
        () => undefined,
        () => undefined,
      );
      throw toApiError(packagesError);
    }

    return fetchTariffById(id);
  },

  async updateTariff(id, changes: TariffPatch): Promise<ApiTariff> {
    await requireSession();
    const supabase = getSupabaseClient();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (changes.name !== undefined) patch.name = changes.name.trim();
    if (changes.price !== undefined) patch.price = Math.round(changes.price);
    if (changes.oldPrice !== undefined) {
      patch.old_price = changes.oldPrice === null ? null : Math.round(changes.oldPrice);
    }
    if (changes.description !== undefined) patch.description = changes.description.trim();
    if (changes.categories !== undefined) {
      patch.categories = normalizeTariffCategories(changes.categories);
    }
    if (changes.popular !== undefined) patch.popular = changes.popular;
    if (changes.active !== undefined) patch.active = changes.active;

    const { data: updated, error: updateError } = await supabase
      .from('tariffs')
      .update(patch)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (updateError) throw toApiError(updateError);
    if (!updated) throw notFound(`Тариф ${id} не найден`);

    if (changes.packages !== undefined) {
      assertPackages(changes.packages);
      const rows = changes.packages.map((pkg, index) => toTariffPackageRow(id, pkg, index));
      const { error: upsertError } = await supabase
        .from('tariff_packages')
        .upsert(rows, { onConflict: 'id' });
      if (upsertError) throw toApiError(upsertError);

      // Удаляем пакеты, которых больше нет в форме.
      const keepIds = new Set(rows.map((row) => row.id));
      const { data: existing, error: existingError } = await supabase
        .from('tariff_packages')
        .select('id')
        .eq('tariff_id', id);
      if (existingError) throw toApiError(existingError);
      const removedIds = ((existing ?? []) as Array<{ id: string }>)
        .map((row) => row.id)
        .filter((packageId) => !keepIds.has(packageId));
      if (removedIds.length > 0) {
        const { error: deleteError } = await supabase
          .from('tariff_packages')
          .delete()
          .in('id', removedIds);
        if (deleteError) throw toApiError(deleteError);
      }
    }

    return fetchTariffById(id);
  },

  async deleteTariff(id): Promise<MutationOk> {
    await requireSession();
    // Пакеты удалятся каскадом (ON DELETE CASCADE).
    const { data, error } = await getSupabaseClient()
      .from('tariffs')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Тариф ${id} не найден`);
    return { ok: true, id };
  },

  /* --------------------------- витрина (герой) ---------------------------- */
  async listStorefrontCards(options = {}): Promise<ApiStorefrontCard[]> {
    throwIfAborted(options.signal);
    const { data, error } = await getSupabaseClient()
      .from('storefront_card')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('updated_at', { ascending: true });
    if (error) throw toApiError(error);
    return ((data ?? []) as StorefrontCardRow[]).map(toApiStorefrontCard);
  },

  async createStorefrontCard(input: StorefrontCardInput): Promise<ApiStorefrontCard> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('storefront_card')
      .insert({ id: createId('card'), sort_order: input.sortOrder, ...toStorefrontCardRow(input) })
      .select('*')
      .single();
    if (error) throw toApiError(error);
    return toApiStorefrontCard(data as StorefrontCardRow);
  },

  async updateStorefrontCard(id, input): Promise<ApiStorefrontCard> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('storefront_card')
      .update({ sort_order: input.sortOrder, ...toStorefrontCardRow(input) })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Карточка ${id} не найдена`);
    return toApiStorefrontCard(data as StorefrontCardRow);
  },

  async deleteStorefrontCard(id): Promise<MutationOk> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('storefront_card')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Карточка ${id} не найдена`);
    return { ok: true, id };
  },

  /* ------------------------------- категории ------------------------------- */
  async listCategories(options = {}): Promise<ApiCategory[]> {
    throwIfAborted(options.signal);
    const { data, error } = await getSupabaseClient()
      .from('categories')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw toApiError(error);
    return ((data ?? []) as CategoryRow[]).map(toApiCategory);
  },

  async createCategory(input: CategoryInput): Promise<ApiCategory> {
    await requireSession();
    const name = input.name.trim();
    const { data, error } = await getSupabaseClient()
      .from('categories')
      .insert({ id: createId('cat'), name })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') {
        throw new ApiError(409, 'CONFLICT', `Категория «${name}» уже существует`, [
          { path: 'name', message: 'Такая категория уже есть' },
        ]);
      }
      throw toApiError(error);
    }
    return toApiCategory(data as CategoryRow);
  },

  async deleteCategory(id): Promise<MutationOk> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('categories')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) {
      // FK numbers.category → categories.name c ON DELETE RESTRICT.
      if (error.code === '23503') {
        throw new ApiError(
          409,
          'CONFLICT',
          'Нельзя удалить категорию: в ней есть номера. Сначала перенесите или удалите их.',
          [{ path: 'category', message: 'В категории есть номера' }],
        );
      }
      throw toApiError(error);
    }
    if (!data) throw notFound(`Категория ${id} не найдена`);
    return { ok: true, id };
  },

  /* -------------------------------- заказы -------------------------------- */
  async listOrders(query?: OrdersQuery, options = {}): Promise<ApiOrder[]> {
    throwIfAborted(options.signal);
    await requireSession();
    // View `orders_with_items` (security_invoker) отдаёт заказ сразу с позициями
    // в ключе `items` — ровно тот же формат, что у RPC create_order/complete_order.
    let request = getSupabaseClient()
      .from('orders_with_items')
      .select('*')
      .order('created_at', { ascending: false });
    const status = query?.status;
    if (status === 'new' || status === 'completed') request = request.eq('status', status);
    if (query?.limit !== undefined) request = request.limit(query.limit);
    const { data, error } = await request;
    if (error) throw toApiError(error);
    return ((data ?? []) as OrderRow[]).map(toApiOrder);
  },

  async createOrder(input: CreateOrderRequest): Promise<ApiOrder> {
    const { data, error } = await getSupabaseClient().rpc('create_order', {
      payload: {
        customer: input.customer,
        items: input.items.map((item) => ({ kind: item.kind, id: item.id, qty: item.qty })),
      },
    });
    if (error) throw toApiError(error);
    if (!data) throw new ApiError(500, 'INTERNAL', 'Supabase не вернул созданный заказ');
    return toApiOrder(data as OrderRow);
  },

  async completeOrder(id): Promise<ApiOrder> {
    await requireSession();
    const { data, error } = await getSupabaseClient().rpc('complete_order', {
      order_id: id,
    });
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Заказ ${id} не найден`);
    return toApiOrder(data as OrderRow);
  },

  async deleteOrder(id): Promise<MutationOk> {
    await requireSession();
    const { data, error } = await getSupabaseClient()
      .from('orders')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw toApiError(error);
    if (!data) throw notFound(`Заказ ${id} не найден`);
    return { ok: true, id };
  },

  /* -------------------------------- сессия -------------------------------- */
  async login(input: LoginRequest): Promise<LoginResponse> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: input.password,
    });
    if (error) throw mapAuthError(error, 'Не удалось войти. Попробуйте ещё раз.');
    const session = data.session;
    if (!session) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Не удалось войти. Попробуйте ещё раз.');
    }

    let isAdmin = false;
    try {
      isAdmin = await checkIsAdmin();
    } catch (adminError) {
      await supabase.auth.signOut().catch(() => undefined);
      throw adminError;
    }
    if (!isAdmin) {
      await supabase.auth.signOut().catch(() => undefined);
      writeSessionToken(null);
      throw new ApiError(
        403,
        'FORBIDDEN',
        'У этой учётной записи нет доступа к админ-панели. Обратитесь к администратору.',
      );
    }

    writeSessionToken(session.access_token);
    return {
      token: session.access_token,
      expiresAt: sessionExpiresAt(session) ?? new Date().toISOString(),
      admin: { login: session.user.email ?? ADMIN_EMAIL },
    };
  },

  async logout(): Promise<MutationOk> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      // Сеть недоступна — хотя бы локально закрываем сессию в браузере.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
    writeSessionToken(null);
    return { ok: true };
  },

  async me(): Promise<MeResponse> {
    const session = await loadSession();
    if (!session) {
      writeSessionToken(null);
      throw unauthorized();
    }
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      await getSupabaseClient().auth.signOut().catch(() => undefined);
      writeSessionToken(null);
      throw unauthorized('У этой учётной записи нет доступа к админ-панели');
    }
    writeSessionToken(session.access_token);
    return {
      admin: { login: session.user.email ?? ADMIN_EMAIL },
      expiresAt: sessionExpiresAt(session),
    };
  },

  async changePassword(input: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    const supabase = getSupabaseClient();
    const session = await requireSession();

    // Текущий пароль проверяем повторным входом (Supabase не умеет иначе).
    if (input.currentPassword !== undefined && input.currentPassword !== '') {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password: input.currentPassword,
      });
      if (verifyError) {
        const mapped = mapAuthError(verifyError);
        if (mapped.status === 401) {
          throw new ApiError(401, 'INVALID_CREDENTIALS', 'Текущий пароль неверен');
        }
        throw mapped;
      }
    }

    const { error } = await supabase.auth.updateUser({ password: input.newPassword });
    if (error) throw mapAuthError(error, 'Не удалось сменить пароль');

    const updated = (await loadSession()) ?? session;
    return {
      ok: true,
      token: updated.access_token,
      expiresAt: sessionExpiresAt(updated) ?? new Date().toISOString(),
    };
  },

  /* ------------------------------- служебное ------------------------------ */
  async health(): Promise<HealthResponse> {
    // Отдельного health-эндпоинта у Supabase нет: наличие клиента = настроено.
    return { status: 'ok', mode: 'supabase' };
  },
};

/** Перечитать тариф с пакетами после create/update. */
async function fetchTariffById(id: string): Promise<ApiTariff> {
  const { data, error } = await getSupabaseClient()
    .from('tariffs')
    .select(TARIFF_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw toApiError(error);
  if (!data) throw notFound(`Тариф ${id} не найден`);
  return toApiTariff(data as TariffRow);
}
