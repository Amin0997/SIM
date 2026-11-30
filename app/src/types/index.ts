/**
 * Доменные типы MegaTon.
 *
 * Единственный оператор в системе — МегаФон, поэтому отдельного поля `operator`
 * в PhoneNumber / Tariff нет. Формат получения SIM: eSIM или выдача в салоне.
 */

export type NumberCategory = 'красивые' | 'зеркальные' | 'простые';

export type SimFormat = 'eSIM' | 'салон';

export interface PhoneNumber {
  /** Стабильный строковый id, например 'megafon-9999999'. */
  id: string;
  /** Человекочитаемый номер: '+7 999 777-77-77'. */
  number: string;
  /** 10 цифр без кода страны: '9997777777'. */
  digits: string;
  /** Последние 4 цифры номера. */
  suffix: string;
  /** Базовая цена до скидки, ₽. */
  basePrice: number;
  /** Скидка в процентах, 0..90. */
  discountPercent: number;
  /** Ручная цена: если задана, перекрывает basePrice и скидку. */
  manualPrice: number | null;
  format: SimFormat;
  category: NumberCategory;
  tags: string[];
  description?: string;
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
  formats: SimFormat[];
  popular: boolean;
  active: boolean;
  /** ISO-строка. */
  createdAt: string;
}

export type CartItemKind = 'number' | 'tariff';

export interface CartItem {
  kind: CartItemKind;
  /** id PhoneNumber или Tariff. */
  id: string;
  qty: number;
}

/** Способ получения: eSIM удалённо или физическая SIM в салоне. */
export type DeliveryMethod = SimFormat;

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  delivery: DeliveryMethod;
  city: string;
}

export interface Order {
  id: string;
  createdAt: string;
  /** Снимок позиций на момент оформления. */
  items: CartItem[];
  /** Итоговая сумма, ₽. */
  total: number;
  customer: CustomerInfo;
}

export interface SessionState {
  isAuthenticated: boolean;
  /** Демо-пароль администратора (по умолчанию 'admin'). */
  password: string;
}

/** Заголовок и описание раздела для плейсхолдеров страниц. */
export interface PageMeta {
  title: string;
  description: string;
}
