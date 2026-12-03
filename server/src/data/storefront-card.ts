import type { StorefrontCard } from '../types.js';

/**
 * Заглушки карточек на главной: их видит посетитель, пока админ не заполнил
 * карусель в разделе «Витрина». Три штуки — чтобы стопка из трёх карточек и
 * стрелки работали сразу после обновления.
 */
export const DEFAULT_STOREFRONT_CARDS: ReadonlyArray<Omit<StorefrontCard, 'updatedAt'>> = [
  {
    id: 'card-main',
    sortOrder: 0,
    number: '+7 999 777-77-77',
    digits: '9997777777',
    tariffName: 'МегаФон Оптимум',
    tariffPrice: 599,
    internetGb: 30,
    internetUnlimited: false,
    minutes: 600,
    minutesUnlimited: false,
    sms: 300,
    smsUnlimited: false,
    socialUnlimited: true,
    active: true,
  },
  {
    id: 'card-premium',
    sortOrder: 1,
    number: '+7 925 555-55-55',
    digits: '9255555555',
    tariffName: 'МегаФон Премиум',
    tariffPrice: 1290,
    internetGb: 0,
    internetUnlimited: true,
    minutes: 0,
    minutesUnlimited: true,
    sms: 0,
    smsUnlimited: true,
    socialUnlimited: true,
    active: true,
  },
  {
    id: 'card-start',
    sortOrder: 2,
    number: '+7 903 111-22-33',
    digits: '9031112233',
    tariffName: 'МегаФон Старт',
    tariffPrice: 390,
    internetGb: 15,
    internetUnlimited: false,
    minutes: 300,
    minutesUnlimited: false,
    sms: 100,
    smsUnlimited: false,
    socialUnlimited: false,
    active: true,
  },
];

/** Свежие копии заглушек с текущей датой обновления. */
export function createDefaultStorefrontCards(now = new Date().toISOString()): StorefrontCard[] {
  return DEFAULT_STOREFRONT_CARDS.map((card) => ({ ...card, updatedAt: now }));
}
