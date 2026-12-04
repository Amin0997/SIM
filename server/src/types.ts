/**
 * Доменные типы MegaTon (серверная копия app/src/types/index.ts).
 *
 * Отличия от прежней модели (требование заказчика):
 *  - поле `format` у PhoneNumber и `formats` у Tariff УДАЛЕНО: любой номер/тариф
 *    доступен и как eSIM, и в салоне;
 *  - у PhoneNumber есть `popular: boolean` — бейдж «популярный номер недели»
 *    (витрина показывает по нему отдельный блок). Сортировки по популярности нет;
 *  - у Tariff остаётся `popular: boolean` — это бейдж «хит», а не сортировка.
 *
 * Единственный оператор — МегаФон, поэтому поля `operator` нет.
 */

/**
 * Категория номера — теперь справочник из админки, поэтому это просто строка.
 * В номере хранится НАЗВАНИЕ категории (например «серебро»), а справочник
 * категорий задаёт список доступных значений и фильтры витрины.
 */
export type NumberCategory = string;

/** Категория номеров (справочник, управляется в админке). */
export interface Category {
  /** Стабильный id (slug/случайный), не зависит от названия. */
  id: string;
  /** Название категории, которое видит посетитель и которое хранит номер. */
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
   * Бейдж «популярный номер недели»: true — номер попадает в блок «Популярное
   * на этой неделе» на витрине. Это метка, а не сортировка.
   */
  popular: boolean;
  active: boolean;
  /** ISO-строка. */
  createdAt: string;
}

export type Unlimited = 'Безлимит';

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

export type TariffCategory = 'calls' | 'internet' | 'devices';

export const TARIFF_CATEGORIES: readonly TariffCategory[] = ['calls', 'internet', 'devices'];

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
  /** Бейдж «хит». Не используется для сортировки. */
  popular: boolean;
  active: boolean;
  /** ISO-строка. */
  createdAt: string;
}

/**
 * Карточка-витрина на главной странице (герой справа). Заполняется в админке
 * (раздел «Витрина»): номер, тариф и пакеты выводятся на главной как есть.
 *
 * Это не товар каталога, а рекламная «плашка»: номер здесь может быть любым
 * (в том числе демонстрационным), поэтому отдельного id/цены номера нет.
 */
export interface StorefrontCard {
  /** Стабильный id карточки. */
  id: string;
  /** Порядок показа в карусели на главной (0 — первая). */
  sortOrder: number;
  /** Человекочитаемый номер: '+7 999 777-77-77'. */
  number: string;
  /** 10 цифр без кода страны — для проверки/уникальности в форме. */
  digits: string;
  /** Название тарифа на плашке. Пустая строка — не показывать строку тарифа. */
  tariffName: string;
  /** Абонентская плата, ₽/мес; null — не показывать цену. */
  tariffPrice: number | null;
  /** Интернет, ГБ (если internetUnlimited === false). */
  internetGb: number;
  /** Безлимитный интернет — плитка «∞ интернет». */
  internetUnlimited: boolean;
  /** Минуты (если minutesUnlimited === false). */
  minutes: number;
  /** Безлимитные минуты — плитка «∞ минуты». */
  minutesUnlimited: boolean;
  /** СМС в пакете (если smsUnlimited === false). */
  sms: number;
  /** Безлимитные СМС — плитка «∞ СМС». */
  smsUnlimited: boolean;
  /** Отдельный тогл «Безлимит на соцсети» — отдельная иконка на карточке. */
  socialUnlimited: boolean;
  /** false — показываем заглушку по умолчанию вместо заполненной карточки. */
  active: boolean;
  /** ISO-строка последнего сохранения из админки. */
  updatedAt: string;
}

/** Способ получения заказа. Валиден для ЛЮБОГО товара: eSIM или салон. */
export type DeliveryMethod = 'eSIM' | 'салон';

export const DELIVERY_METHODS: readonly DeliveryMethod[] = ['eSIM', 'салон'];

/**
 * Предпочитаемый способ связи с покупателем по заказу. Приходит с витрины
 * (опционально), по умолчанию — звонок.
 */
export type PreferredContact = 'whatsapp' | 'telegram' | 'max' | 'call';

export const PREFERRED_CONTACTS: readonly PreferredContact[] = ['whatsapp', 'telegram', 'max', 'call'];

export const DEFAULT_PREFERRED_CONTACT: PreferredContact = 'call';

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  delivery: DeliveryMethod;
  city: string;
  /** Канал связи; у старых заказов миграция проставляет 'call'. */
  preferredContact: PreferredContact;
}

export type CartItemKind = 'number' | 'tariff';

/** Позиция корзины в запросе на создание заказа. */
export interface CartItemInput {
  kind: CartItemKind;
  /** id PhoneNumber или Tariff. */
  id: string;
  qty: number;
}

/**
 * Позиция заказа: снимок на момент оформления (название и цена зафиксированы
 * сервером по актуальным данным на момент покупки).
 */
export interface OrderItem extends CartItemInput {
  /** Заголовок позиции: '+7 925 777-77-77' или 'МегаФон Оптимум'. */
  title: string;
  /** Цена за единицу на момент оформления, ₽. */
  unitPrice: number;
  /** unitPrice * qty, ₽. */
  lineTotal: number;
}

/**
 * Жизненный цикл заказа: `new` — ждёт обработки, `completed` — завершён и
 * перенесён в историю. Других статусов пока нет.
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
  /** Статус; у старых заказов миграция проставляет 'new'. */
  status: OrderStatus;
  /** ISO-время завершения; null пока заказ не завершён. */
  completedAt: string | null;
}

export interface AdminAccount {
  /** scrypt-хэш пароля в формате 'scrypt$<saltHex>$<hashHex>'. */
  passwordHash: string;
  updatedAt: string;
}

export interface Stats {
  orders: number;
  requests: number;
}

/** Полный документ JSON-базы. */
export interface Database {
  /** Версия схемы файла — для миграций/авто-пересева. */
  version: number;
  createdAt: string;
  updatedAt: string;
  numbers: PhoneNumber[];
  tariffs: Tariff[];
  /** Справочник категорий номеров (админка). */
  categories: Category[];
  orders: Order[];
  /** Карточки-витрины на главной: карусель из 3 наложенных карточек. */
  storefrontCards: StorefrontCard[];
  settings: {
    admin: AdminAccount;
    stats: Stats;
  };
}
