import {
  copyFile,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { Config } from '../config.js';
import {
  DELIVERY_METHODS,
  PREFERRED_CONTACTS,
  TARIFF_CATEGORIES,
  type Category,
  type CustomerInfo,
  type Database,
  type Order,
  type OrderItem,
  type PhoneNumber,
  type StorefrontCard,
  type Tariff,
  type TariffCategory,
  type TariffPackage,
} from '../types.js';
import { log } from '../lib/log.js';
import { DEFAULT_ADMIN_PASSWORD, hashPasswordSync } from './password.js';
import { createDefaultStorefrontCards } from '../data/storefront-card.js';
import { SEED_NUMBERS, SEED_TARIFFS } from '../data/seed.js';
import { SEED_CATEGORIES } from '../data/seed-categories.js';
import { formatNumber, normalizeDigits } from '../lib/pricing.js';

/** Версия схемы файла. Меняется, если структура db.json несовместима со старыми данными. */
export const DB_VERSION = 1;

const EMPTY_PHASE = 'empty';
const READY_PHASE = 'ready';

/**
 * Состояние, разделяемое всеми JsonDb-клиентами одного файла в процессе.
 * Разные процессы (dev-сервер + `npm run seed`, несколько реплик) остаются
 * опасными — это зафиксировано в README: JSON-хранилище рассчитано на один
 * процесс-владелец.
 */
interface SharedState {
  state: Database | null;
  phase: string;
  queue: Promise<unknown>;
  refs: number;
}

const REGISTRY = new Map<string, SharedState>();

function acquireSharedState(file: string): SharedState {
  const existing = REGISTRY.get(file);
  if (existing) {
    existing.refs += 1;
    return existing;
  }
  const created: SharedState = {
    state: null,
    phase: EMPTY_PHASE,
    queue: Promise.resolve(),
    refs: 1,
  };
  REGISTRY.set(file, created);
  return created;
}

/**
 * JSON-хранилище без ORM и без native-модулей.
 *
 * - весь документ держится в памяти, запись — атомарная: пишем во временный
 *   файл в той же папке и делаем rename поверх db.json (на Windows rename
 *   атомарен в пределах тома, поэтому читатель никогда не увидит полфайла);
 * - записи сериализуются промис-цепочкой, чтобы параллельные запросы не
 *   теряли обновления;
 * - при первом старте (или если файл битый/старой версии) база создаётся из
 *   сидов и сразу пишется на диск; битый файл сохраняется в db.json.corrupt-<ts>;
 * - несколько "инстансов" (new JsonDb(...)) на один файл используются в тестах
 *   для проверки персистентности после «перезапуска».
 */
export class JsonDb {
  readonly file: string;
  readonly dataDir: string;

  /**
   * Общее состояние на файл в пределах процесса. Несколько клиентов JsonDb на
   * один db.json получают ОДИН объект базы и ОДНУ очередь операций, иначе:
   * 1) два параллельных init() разом решат, что файла нет, и дважды посеют его
   *    (оверрайт «tmp -> db.json» на Windows падает с EPERM, а если успевает —
   *    одна из копий пишет в файл устаревшими данными);
   * 2) запись через один клиент была бы не видна другому (кеш в памяти).
   */
  private readonly shared: SharedState;

  constructor(
    private readonly options: {
      dataDir: string;
      adminPassword?: string;
      /** Тесты: создавать базу с демо-каталогом (24 номера/12 тарифов). */
      seedDemo?: boolean;
    },
  ) {
    this.dataDir = options.dataDir;
    this.file = path.join(options.dataDir, 'db.json');
    this.shared = acquireSharedState(path.resolve(this.file));
  }

  private get state(): Database | null {
    return this.shared.state;
  }

  private set state(value: Database | null) {
    this.shared.state = value;
  }

  private get phase(): string {
    return this.shared.phase;
  }

  private set phase(value: string) {
    this.shared.phase = value;
  }

  private get queue(): Promise<unknown> {
    return this.shared.queue;
  }

  private set queue(value: Promise<unknown>) {
    this.shared.queue = value;
  }

  /**
   * Перечитывает файл с диска, сбрасывая кеш в памяти.
   *
   * Нужен для настоящего «перезапуска» в тестах и для сценариев, когда файл
   * меняли снаружи (`npm run seed`, ручная правка). В обычной работе вызывать
   * не нужно: все клиенты JsonDb в процессе уже делят состояние и очередь.
   */
  async reload(): Promise<void> {
    await this.enqueue(async () => {
      this.state = null;
      this.phase = EMPTY_PHASE;
      await this.loadInternal();
    });
  }

  static fromConfig(config: Config): JsonDb {
    return new JsonDb({
      dataDir: config.dataDir,
      adminPassword: config.adminPassword,
      seedDemo: config.seedDemo,
    });
  }

  /** Загружает (или создаёт) базу. Идемпотентно; параллельные вызовы ждут первую загрузку. */
  async init(): Promise<void> {
    if (this.isReady) return;
    await this.enqueue(() => this.loadInternal());
  }

  /** Синхронный доступ к данным (после init). Возвращает живые объекты — не мутируйте их. */
  get db(): Database {
    if (!this.state) throw new Error('JsonDb не инициализирована — сначала await db.init()');
    return this.state;
  }

  get isReady(): boolean {
    return this.phase === READY_PHASE;
  }

  /**
   * Выполняет мутацию над базой и персистит результат.
   *
   * Транзакционность: если мутация бросает ПОСЛЕ частичного изменения (например,
   * в цикле проверили 3 позиции заказа, а на 5-й оказался товар не найден),
   * состояние восстанавливается из снимка. Иначе банковские/заказные операции
   * могли бы оставить базу в полуизменённом виде.
   */
  async mutate<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
    return this.enqueue(async () => {
      if (!this.isReady) await this.loadInternal();
      const db = this.db;
      const snapshot = structuredClone(db);
      let result: T;
      try {
        result = await fn(db);
      } catch (error) {
        this.state = snapshot;
        throw error;
      }
      db.updatedAt = new Date().toISOString();
      await this.persist();
      return result;
    });
  }

  /** Чтение внутри очереди: гарантирует, что нет «полумутации» в процессе. */
  async read<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
    return this.enqueue(() => fn(this.db));
  }

  /** Функция проброса запроса: атомарно с точки зрения других операций. */
  async withLock<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
    return this.enqueue(() => fn(this.db));
  }

  /** Полная перезапись содержимого (сброс к сидам) с сохранением пароля админа. */
  async reset(options: { adminPassword?: string; keepPassword?: boolean } = {}): Promise<void> {
    await this.mutate((db) => {
      const preservePassword = options.keepPassword !== false;
      const admin = preservePassword
        ? db.settings.admin
        : {
            passwordHash: options.adminPassword === undefined
              ? hashPasswordSync(DEFAULT_ADMIN_PASSWORD)
              : hashPasswordSync(options.adminPassword),
            updatedAt: new Date().toISOString(),
          };
      const fresh = createSeedDatabase(admin, undefined, this.options.seedDemo === true);
      db.version = fresh.version;
      db.createdAt = fresh.createdAt;
      db.numbers = fresh.numbers;
      db.tariffs = fresh.tariffs;
      db.categories = fresh.categories;
      db.orders = fresh.orders;
      db.storefrontCards = fresh.storefrontCards;
      db.settings = fresh.settings;
    });
  }

  // -------------------------------------------------------------------------
  // internal
  // -------------------------------------------------------------------------

  private enqueue<T>(task: () => T | Promise<T>): Promise<T> {
    const run = this.queue.then(async () => task());
    // ошибка одной операции не должна ломать очередь следующих
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async loadInternal(): Promise<void> {
    if (this.isReady) return;
    const previous = this.phase;
    this.phase = 'loading';
    try {
      await this.load();
      this.phase = READY_PHASE;
    } catch (error) {
      this.phase = previous;
      throw error;
    }
  }

  private async load(): Promise<void> {
    await mkdir(this.dataDir, { recursive: true });
    let raw: string | null = null;
    try {
      raw = await readFile(this.file, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }

    if (raw === null || raw.trim() === '') {
      this.state = createSeedDatabase(undefined, this.options.adminPassword, this.options.seedDemo === true);
      await this.persist();
      log('db', `создана база из сидов: ${this.state.numbers.length} номеров, ${this.state.tariffs.length} тарифов -> ${this.file}`);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      await this.quarantineBrokenFile('некорректный JSON');
      this.state = createSeedDatabase(undefined, this.options.adminPassword, this.options.seedDemo === true);
      await this.persist();
      return;
    }

    const normalized = normalizeDatabase(parsed);
    if (!normalized) {
      await this.quarantineBrokenFile('неожиданная структура файла');
      this.state = createSeedDatabase(undefined, this.options.adminPassword, this.options.seedDemo === true);
      await this.persist();
      return;
    }

    this.state = normalized;
    if (
      normalized.version !== DB_VERSION ||
      !parsedMatchesSchema(parsed) ||
      raw !== JSON.stringify(normalized, null, 2)
    ) {
      await this.persist();
      log('db', 'схема приведена к актуальной версии и записана на диск');
    }
  }

  private async quarantineBrokenFile(reason: string): Promise<void> {
    const backup = `${this.file}.corrupt-${Date.now()}`;
    try {
      await copyFile(this.file, backup);
      log('db', `файл базы повреждён (${reason}), резервная копия: ${backup}`);
    } catch {
      log('db', `файл базы повреждён (${reason}), резервную копию создать не удалось`);
    }
  }

  /** Атомарная запись: tmp в той же папке + rename (на Windows rename в пределах тома атомарен). */
  private async persist(): Promise<void> {
    const snapshot = JSON.stringify(this.db, null, 2);
    const tmp = path.join(this.dataDir, `.db.${process.pid}.${Date.now()}.${randomBytes(4).toString('hex')}.tmp`);
    await writeFile(tmp, snapshot, 'utf8');
    try {
      await renameWithRetry(tmp, this.file);
    } catch (error) {
      await rm(tmp, { force: true }).catch(() => undefined);
      throw error;
    }
  }
}

/**
 * rename с ретраями: на Windows антивирус/индексатор может кратковременно
 * держать дескриптор целевого файла и вернуть EPERM/EACCES/EBUSY. Повторяем
 * несколько раз с короткой паузой — это не нарушает атомарность (читатель
 * всегда видит либо старый, либо новый целиком записанный файл).
 */
async function renameWithRetry(from: string, to: string): Promise<void> {
  const retryable = new Set(['EPERM', 'EACCES', 'EBUSY']);
  let lastError: unknown;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      lastError = error;
      const code = (error as NodeJS.ErrnoException).code ?? '';
      if (!retryable.has(code)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
    }
  }
  throw lastError;
}

// ---------------------------------------------------------------------------
// seed / нормализация
// ---------------------------------------------------------------------------

interface AdminShape {
  passwordHash: string;
  updatedAt: string;
}

export function createSeedDatabase(
  admin?: AdminShape,
  adminPassword?: string,
  demo = false,
): Database {
  const now = new Date().toISOString();
  return {
    version: DB_VERSION,
    createdAt: now,
    updatedAt: now,
    // В бою каталог наполняется только из админки. Демо-набор включается
    // опцией seedDemo (тесты) — там же категории «красивые/зеркальные/простые».
    numbers: demo ? structuredClone(SEED_NUMBERS) : [],
    tariffs: demo
      ? SEED_TARIFFS.map((tariff) => normalizeTariff(structuredClone(tariff))).filter(
          (tariff): tariff is Tariff => tariff !== null,
        )
      : [],
    categories: demo ? structuredClone(SEED_CATEGORIES) : [],
    orders: [],
    storefrontCards: createDefaultStorefrontCards(now),
    settings: {
      admin: admin ?? {
        passwordHash: hashPasswordSync(adminPassword ?? DEFAULT_ADMIN_PASSWORD),
        updatedAt: now,
      },
      stats: { orders: 0, requests: 0 },
    },
  };
}

function cloneSeed<T>(items: readonly T[]): T[] {
  return JSON.parse(JSON.stringify(items)) as T[];
}

/**
 * Приводит содержимое файла к текущей схеме. Возвращает null, если это не
 * похоже на базу MegaTon (тогда файл уезжает в карантин и база пересоздаётся).
 */
export function normalizeDatabase(raw: unknown): Database | null {
  if (!isObject(raw)) return null;
  if (!Array.isArray(raw.numbers) && !Array.isArray(raw.tariffs) && !Array.isArray(raw.orders)) return null;

  const now = new Date().toISOString();
  const adminRaw = isObject(raw.settings) ? raw.settings.admin : undefined;
  const admin: AdminShape = isObject(adminRaw) && typeof adminRaw.passwordHash === 'string'
    ? { passwordHash: adminRaw.passwordHash, updatedAt: typeof adminRaw.updatedAt === 'string' ? adminRaw.updatedAt : now }
    : { passwordHash: hashPasswordSync(DEFAULT_ADMIN_PASSWORD), updatedAt: now };

  const numbers: PhoneNumber[] = Array.isArray(raw.numbers)
    ? raw.numbers.map(normalizeNumber).filter((n): n is PhoneNumber => n !== null)
    : [];
  const tariffs: Tariff[] = Array.isArray(raw.tariffs)
    ? raw.tariffs.map(normalizeTariff).filter((t): t is Tariff => t !== null)
    : [];
  const categories: Category[] = Array.isArray(raw.categories)
    ? raw.categories.map(normalizeCategory).filter((c): c is Category => c !== null)
    : [];
  const ordersRaw = isObject(raw.settings) && isObject(raw.settings.stats) ? raw.settings.stats : undefined;

  return {
    version: DB_VERSION,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    numbers,
    tariffs,
    categories,
    orders: Array.isArray(raw.orders)
      ? raw.orders.map((order) => normalizeOrder(order, now)).filter((order): order is Order => order !== null)
      : [],
    // Карточки-витрины появились позже базы: у старых файлов была одна
    // storefrontCard — превращаем её в массив, иначе подставляем три заглушки.
    storefrontCards: normalizeStorefrontCards(raw, now),
    settings: {
      admin,
      stats: {
        orders: num(ordersRaw?.orders) ?? 0,
        requests: num(ordersRaw?.requests) ?? 0,
      },
    },
  };
}

/** Вырезает format/formats из записи номера (миграция старого файла). */
function normalizeNumber(raw: unknown): PhoneNumber | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.number !== 'string' || typeof raw.digits !== 'string') return null;
  if (typeof raw.basePrice !== 'number' || typeof raw.category !== 'string') return null;
  return {
    id: raw.id,
    number: raw.number,
    digits: raw.digits,
    suffix: typeof raw.suffix === 'string' ? raw.suffix : raw.digits.slice(-4),
    basePrice: raw.basePrice,
    discountPercent: num(raw.discountPercent) ?? 0,
    manualPrice: num(raw.manualPrice),
    category: raw.category as PhoneNumber['category'],
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === 'string') : [],
    ...(typeof raw.description === 'string' ? { description: raw.description } : {}),
    // Поле появилось вместе с блоком «Популярное на этой неделе»: у старых
    // записей его нет — по умолчанию false (флаг не теряем, если true).
    popular: raw.popular === true,
    active: raw.active !== false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

const VALID_TARIFF_CATEGORIES = new Set<string>(TARIFF_CATEGORIES);

function inferLegacyTariffCategories(name: string, packages: TariffPackage[]): TariffCategory[] {
  const lower = name.toLowerCase();
  const main = packages[0];
  const gb = main?.internetGb ?? null;
  const minutes = main?.minutes ?? null;
  const result = new Set<TariffCategory>();

  if (/роутер|планшет|детск|устройств|модем/.test(lower)) result.add('devices');
  if (gb === 'Безлимит' || (typeof gb === 'number' && gb >= 30)) result.add('internet');
  if (minutes === 'Безлимит' || (typeof minutes === 'number' && minutes >= 800)) {
    result.add('calls');
  }
  if (result.size === 0) result.add('calls');
  return TARIFF_CATEGORIES.filter((category) => result.has(category));
}

function normalizeTariff(raw: unknown): Tariff | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string' || typeof raw.price !== 'number') return null;
  const rawPackages = Array.isArray(raw.packages) ? raw.packages.filter(isObject) : [];
  const packages: TariffPackage[] = rawPackages.map((pkg, index) => ({
    id: typeof pkg.id === 'string' ? pkg.id : `pkg-${index + 1}`,
    title: typeof pkg.title === 'string' ? pkg.title : 'Пакет',
    internetGb: pkg.internetGb === 'Безлимит' ? 'Безлимит' : (num(pkg.internetGb) ?? 0),
    minutes: pkg.minutes === 'Безлимит' ? 'Безлимит' : (num(pkg.minutes) ?? 0),
    // СМС появились позже: у старых пакетов поля нет — это 0, а не «Безлимит».
    sms: pkg.sms === 'Безлимит' ? 'Безлимит' : (num(pkg.sms) ?? 0),
    socialUnlimited: pkg.socialUnlimited === true,
    ...(num(pkg.priceAddon) !== undefined ? { priceAddon: num(pkg.priceAddon) as number } : {}),
  }));
  const categories: TariffCategory[] = Array.isArray(raw.categories)
    ? TARIFF_CATEGORIES.filter((category) =>
        (raw.categories as unknown[]).some(
          (item) => typeof item === 'string' && VALID_TARIFF_CATEGORIES.has(item) && item === category,
        ),
      )
    : inferLegacyTariffCategories(raw.name, packages);
  return {
    id: raw.id,
    name: raw.name,
    price: raw.price,
    oldPrice: num(raw.oldPrice),
    description: typeof raw.description === 'string' ? raw.description : '',
    packages,
    categories,
    popular: raw.popular === true,
    active: raw.active !== false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

/** Категория номера: название обязательно, id досоздаём для старых записей. */
function normalizeCategory(raw: unknown): Category | null {
  if (!isObject(raw) || typeof raw.name !== 'string' || raw.name.trim() === '') return null;
  const name = raw.name.trim();
  return {
    id: typeof raw.id === 'string' && raw.id.trim() !== '' ? raw.id : `cat-${name.toLowerCase()}`,
    name,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

/** Одна карточка-витрина: мягко чинит старые/битые поля. */
function normalizeStorefrontCard(
  raw: unknown,
  now: string,
  index: number,
): StorefrontCard {
  const fallback = createDefaultStorefrontCards(now)[0] as StorefrontCard;
  if (!isObject(raw)) return { ...fallback, id: `card-${index + 1}`, sortOrder: index };

  const rawDigits = typeof raw.digits === 'string' ? raw.digits : '';
  const digits =
    /^\d{10}$/.test(rawDigits)
      ? rawDigits
      : typeof raw.number === 'string' && /^\d{10}$/.test(normalizeDigits(raw.number))
        ? normalizeDigits(raw.number)
        : fallback.digits;

  const tariffPrice = raw.tariffPrice === undefined ? fallback.tariffPrice : num(raw.tariffPrice);
  return {
    id: typeof raw.id === 'string' && raw.id.trim() !== '' ? raw.id : `card-${index + 1}`,
    sortOrder: Math.max(0, Math.round(num(raw.sortOrder) ?? index)),
    number: typeof raw.number === 'string' && raw.number.trim() !== '' ? raw.number : formatNumber(digits),
    digits,
    tariffName: typeof raw.tariffName === 'string' ? raw.tariffName : fallback.tariffName,
    tariffPrice: tariffPrice === null ? null : Math.max(0, Math.round(tariffPrice)),
    internetGb: Math.max(0, Math.round(num(raw.internetGb) ?? fallback.internetGb)),
    internetUnlimited: raw.internetUnlimited === true,
    minutes: Math.max(0, Math.round(num(raw.minutes) ?? fallback.minutes)),
    minutesUnlimited: raw.minutesUnlimited === true,
    sms: Math.max(0, Math.round(num(raw.sms) ?? fallback.sms)),
    smsUnlimited: raw.smsUnlimited === true,
    socialUnlimited: raw.socialUnlimited === true,
    active: raw.active !== false,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
}

/**
 * Массив карточек-витрин: понимает и новый формат (storefrontCards), и старый
 * одиночный storefrontCard. Пустой массив сохраняем как пустой — админ мог
 * удалить все карточки, и витрина должна показать заглушку сама.
 */
function normalizeStorefrontCards(raw: Record<string, unknown>, now: string): StorefrontCard[] {
  const list = Array.isArray(raw.storefrontCards)
    ? raw.storefrontCards
    : isObject(raw.storefrontCard)
      ? [raw.storefrontCard]
      : null;
  if (list === null) return createDefaultStorefrontCards(now);

  const seen = new Set<string>();
  return list
    .map((item, index) => normalizeStorefrontCard(item, now, index))
    .map((card, index) => {
      let id = card.id;
      while (seen.has(id)) id = `${id}-${index + 1}`;
      seen.add(id);
      return { ...card, id };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Миграция заказа к текущей схеме:
 *  - старые записи без `status` считаются новыми (`new`);
 *  - `completedAt` — null, пока заказ не завершён (у завершённых без даты
 *    подставляем текущий момент, чтобы история не теряла запись);
 *  - `customer.preferredContact` по умолчанию 'call'.
 */
function normalizeOrder(raw: unknown, now: string): Order | null {
  if (!isObject(raw) || typeof raw.id !== 'string') return null;
  const customerRaw = isObject(raw.customer) ? raw.customer : {};
  const items: OrderItem[] = (Array.isArray(raw.items) ? raw.items.filter(isObject) : []).flatMap((item) => {
    if (item.kind !== 'number' && item.kind !== 'tariff') return [];
    if (typeof item.id !== 'string') return [];
    const qty = num(item.qty) ?? 1;
    const unitPrice = num(item.unitPrice) ?? 0;
    return [
      {
        kind: item.kind,
        id: item.id,
        qty,
        title: typeof item.title === 'string' ? item.title : item.id,
        unitPrice,
        lineTotal: num(item.lineTotal) ?? unitPrice * qty,
      },
    ];
  });

  const delivery: CustomerInfo['delivery'] = DELIVERY_METHODS.includes(
    customerRaw.delivery as CustomerInfo['delivery'],
  )
    ? (customerRaw.delivery as CustomerInfo['delivery'])
    : 'eSIM';
  const preferredContact = PREFERRED_CONTACTS.includes(customerRaw.preferredContact as CustomerInfo['preferredContact'])
    ? (customerRaw.preferredContact as CustomerInfo['preferredContact'])
    : 'call';
  const status: Order['status'] = raw.status === 'completed' ? 'completed' : 'new';
  const completedAt =
    typeof raw.completedAt === 'string' ? raw.completedAt : status === 'completed' ? now : null;

  return {
    id: raw.id,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    items,
    total: num(raw.total) ?? items.reduce((sum, item) => sum + item.lineTotal, 0),
    customer: {
      name: typeof customerRaw.name === 'string' ? customerRaw.name : '',
      phone: typeof customerRaw.phone === 'string' ? customerRaw.phone : '',
      email: typeof customerRaw.email === 'string' ? customerRaw.email : '',
      delivery,
      city: typeof customerRaw.city === 'string' ? customerRaw.city : '',
      preferredContact,
    },
    status,
    completedAt,
  };
}

function parsedMatchesSchema(raw: unknown): boolean {
  return isObject(raw) && raw.version === DB_VERSION;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}
