/** Константы бренда и контактов. МегаФон — оператор, MegaTon — сервис. */

export const BRAND_NAME = 'MegaTon';
export const BRAND_SUFFIX = 'sim';
export const BRAND_TAGLINE = 'Номера МегаФона: eSIM за 5 минут или SIM-карта в салоне';

export const CONTACT_PHONE_DISPLAY = '8 800 550-05-00';
export const CONTACT_PHONE_TEL = '+78005500500';
export const CONTACT_EMAIL = 'hello@megaton.sim';

export const COMPANY = {
  legalName: 'ООО «Мегатон Сим»',
  inn: '7701234567',
  ogrn: '1237700123456',
  address: 'г. Москва, ул. Тверская, д. 18, корп. 1',
} as const;

export const DEFAULT_ADMIN_PASSWORD = 'admin';

export interface NavItem {
  to: string;
  label: string;
}

/** Основная навигация в шапке. */
export const MAIN_NAV: readonly NavItem[] = [
  { to: '/', label: 'Главная' },
  { to: '/numbers', label: 'Номера' },
  { to: '/tariffs', label: 'Тарифы' },
  { to: '/how', label: 'Как это работает' },
  { to: '/faq', label: 'Вопросы' },
];

/** Нижние мобильные табы (кроме корзины). */
export const MOBILE_TABS: readonly NavItem[] = [
  { to: '/', label: 'Главная' },
  { to: '/numbers', label: 'Номера' },
  { to: '/tariffs', label: 'Тарифы' },
  { to: '/faq', label: 'Помощь' },
];
