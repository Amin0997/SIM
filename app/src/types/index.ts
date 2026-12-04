/**
 * Доменные типы MegaTon.
 *
 * Единственный оператор в системе — МегаФон, поэтому отдельного поля `operator`
 * в PhoneNumber / Tariff нет.
 *
 * ВАЖНО (требование заказчика): поля `format` у PhoneNumber и `formats` у Tariff
 * удалены — любой номер и любой тариф доступен и как eSIM, и в салоне. Способ
 * получения выбирает покупатель при оформлении заказа (DeliveryMethod).
 */

/**
 * Категория номера — справочник из админки, поэтому это просто строка.
 * В номере хранится НАЗВАНИЕ категории (например «серебро»).
 */
export type NumberCategory = string;

/** Категория номеров (справочник, управляется в админке). */
export interface Category {
  id: string;
  /** Название, которое видит посетитель (и которое хранит номер). */
  name: string;
  /** ISO-строка. */
  createdAt: string;
}

export interface PhoneNumber {
  /** Стабильный строковый id, например 'megafon-9999999'. */
  id: string;
  /** Человекочитаемый номер: '+7 925 999-99-99'. */
  number: string;
  /** 10 цифр без кода страны: '9259999999'. */
  digits: string;
  /** Последние 4 цифры номера. */
  suffix: string;
  /** Базовая цена до скидки, ₽. */
  basePrice: number;
  /** Скидка в процентах, 0..90. */
  discountPercent: number;
  /** Ручная цена: если задана, перекрывает basePrice и скидку. */
  manualPrice: number | null;
  category: NumberCategory;
  tags: string[];
  description?: string;
  /**
   * Бейдж «популярный номер недели»: true — номер показывается в блоке
   * «Популярное на этой неделе» на витрине. Это метка, а не сортировка.
   */
  popular: boolean;
  active: boolean;
  /** ISO-строка. */
  createdAt: string;
}

export type Unlimited = 'Безлимит';

/** Категории тарифа для фильтров на витрине («Для чего тариф»). У тарифа может быть несколько. */
export type TariffCategory = 'calls' | 'internet' | 'devices';

export const TARIFF_CATEGORIES: readonly TariffCategory[] = ['calls', 'internet', 'devices'];

export const TARIFF_CATEGORY_LABELS: Record<TariffCategory, string> = {
  calls: 'Звонки',
  internet: 'Интернет',
  devices: 'Устройства',
};

export interface TariffPackage {
  id: string;
  title: string;
  internetGb: number | Unlimited;
  minutes: number | Unlimited;
  /** СМС в пакете; «Безлимит» — без ограничения. */
  sms: number | Unlimited;
  socialUnlimited: boolean;
  /** Доплата за пакет, ₽. */
  priceAddon?: number;
}

export interface Tariff {
  id: string;
  name: string;
  /** Абонентская плата, ₽/мес. */
  price: number;
  /** Старая цена для отображения скидки, null если скидки нет. */
  oldPrice: number | null;
  description: string;
  packages: TariffPackage[];
  /** Явно выбранные категории для фильтров витрины («Звонки», «Интернет», «Устройства»). */
  categories: TariffCategory[];
  /** Бейдж «хит». Это только метка на карточке, сортировки по популярности нет. */
  popular: boolean;
  active: boolean;
  /** ISO-строка. */
  createdAt: string;
}

/**
 * Карточка-витрина на главной (герой справа). Заполняется в админке в разделе
 * «Витрина»: номер, тариф и пакеты. Это рекламная плашка, а не товар каталога.
 */
export interface StorefrontCard {
  /** Стабильный id карточки. */
  id: string;
  /** Порядок показа в карусели (0 — первая). */
  sortOrder: number;
  /** Человекочитаемый номер: '+7 999 777-77-77'. */
  number: string;
  /** 10 цифр без кода страны. */
  digits: string;
  /** Название тарифа; пустая строка — строку тарифа не показываем. */
  tariffName: string;
  /** Цена тарифа, ₽/мес; null — цену не показываем. */
  tariffPrice: number | null;
  /** Интернет, ГБ (когда internetUnlimited === false). */
  internetGb: number;
  /** Безлимитный интернет. */
  internetUnlimited: boolean;
  /** Минуты (когда minutesUnlimited === false). */
  minutes: number;
  /** Безлимитные минуты. */
  minutesUnlimited: boolean;
  /** СМС в пакете. */
  sms: number;
  /** Безлимитные СМС. */
  smsUnlimited: boolean;
  /** Отдельный безлимит на соцсети (отдельная иконка на карточке). */
  socialUnlimited: boolean;
  /** false — на главной показывается заглушка по умолчанию. */
  active: boolean;
  /** ISO-строка последнего сохранения. */
  updatedAt: string;
}

/**
 * Способ получения заказа: eSIM удалённо или физическая SIM в салоне.
 * Не зависит от товара — подходит к любому номеру и тарифу.
 */
export type DeliveryMethod = 'eSIM' | 'салон';

export const DELIVERY_METHODS: readonly DeliveryMethod[] = ['eSIM', 'салон'];

/**
 * Предпочитаемый способ связи с покупателем. Приходит с витрины при оформлении
 * заказа; на сервере по умолчанию — звонок.
 */
export type PreferredContact = 'whatsapp' | 'telegram' | 'max' | 'call';

export const PREFERRED_CONTACTS: readonly PreferredContact[] = [
  'whatsapp',
  'telegram',
  'max',
  'call',
];

export const DEFAULT_PREFERRED_CONTACT: PreferredContact = 'call';

export type CartItemKind = 'number' | 'tariff';

export interface CartItem {
  kind: CartItemKind;
  /** id PhoneNumber или Tariff. */
  id: string;
  qty: number;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  delivery: DeliveryMethod;
  city: string;
  /** Канал связи; у старых заказов сервер отдаёт 'call'. */
  preferredContact?: PreferredContact;
}

/**
 * Позиция заказа: снимок на момент оформления. Название и цены фиксирует
 * сервер по актуальному каталогу — клиент их не присылает.
 */
export interface OrderItem extends CartItem {
  /** '+7 925 777-77-77' или 'МегаФон Оптимум'. */
  title: string;
  /** Цена за единицу на момент оформления, ₽. */
  unitPrice: number;
  /** unitPrice * qty, ₽. */
  lineTotal: number;
}

/**
 * Жизненный цикл заказа: `new` — ждёт обработки (раздел «Заказы»),
 * `completed` — завершён и лежит в истории (`/admin/history`).
 */
export type OrderStatus = 'new' | 'completed';

export const ORDER_STATUSES: readonly OrderStatus[] = ['new', 'completed'];

export interface Order {
  id: string;
  createdAt: string;
  /** Снимок позиций на момент оформления. */
  items: OrderItem[];
  /** Итоговая сумма, ₽. */
  total: number;
  customer: CustomerInfo;
  /** Статус на сервере; у старых записей — 'new' после миграции. */
  status: OrderStatus;
  /** ISO-время завершения; null пока заказ не завершён. */
  completedAt: string | null;
}

/** Администратор: имя учётной записи в системе одно. */
export interface AdminProfile {
  /** Всегда 'admin'. */
  username: 'admin';
  /** ISO-строка; null — пароль ещё не меняли. */
  passwordUpdatedAt: string | null;
  /** ISO-строка окончания сессии. */
  expiresAt: string;
}

/** Заголовок и описание раздела для плейсхолдеров страниц. */
export interface PageMeta {
  title: string;
  description: string;
}
