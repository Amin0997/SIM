/** Константы бренда и контактов. МегаФон — оператор, MegaTon — сервис. */

export const BRAND_NAME = 'MegaTon';
export const BRAND_SUFFIX = 'sim';
export const BRAND_TAGLINE = 'Номера МегаФона: eSIM за 5 минут или SIM-карта в салоне';

/** Основной телефон: мобильный, по нему отвечает поддержка. */
export const CONTACT_PHONE_DISPLAY = '+7 938 311-11-38';
export const CONTACT_PHONE_TEL = '+79383111138';
/** Второй (городской) телефон — показываем в футере. */
export const SECOND_PHONE_DISPLAY = '+7 (8652) 21-11-38';
export const SECOND_PHONE_TEL = '+78652211138';
export const CONTACT_EMAIL = '79283137004@yandex.ru';
/** Единый график поддержки для шапки, футера и страниц. */
export const CONTACT_HOURS = 'ежедневно 8:00–22:00';

/** Мессенджеры для связи: круглая кнопка в футере. */
export interface MessengerLink {
  id: 'max' | 'vk' | 'telegram';
  label: string;
  /** Человеческое название для aria-label. */
  ariaLabel: string;
  href: string;
}

export const MESSENGERS: readonly MessengerLink[] = [
  {
    id: 'max',
    label: 'Max',
    ariaLabel: 'Написать в Max',
    href: 'https://max.ru/id263214474046_biz',
  },
  {
    id: 'vk',
    label: 'VK',
    ariaLabel: 'Написать во ВКонтакте',
    href: 'https://vk.ru/meganumbers',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    ariaLabel: 'Написать в Telegram',
    href: 'https://t.me/megat0nsim',
  },
] as const;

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
