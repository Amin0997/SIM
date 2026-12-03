import type { StorefrontCard } from '@/types';

/**
 * Заглушки карточек на главной — то, что видит посетитель, пока карточки не
 * заполнены в админке (или показ выключен). Три штуки, чтобы стопка из трёх
 * карточек и стрелки работали сразу.
 */
export const DEFAULT_STOREFRONT_CARDS: readonly StorefrontCard[] = [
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
    updatedAt: '1970-01-01T00:00:00.000Z',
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
    updatedAt: '1970-01-01T00:00:00.000Z',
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
    updatedAt: '1970-01-01T00:00:00.000Z',
  },
];

/** Первая заглушка — для одиночных предпросмотров. */
export const DEFAULT_STOREFRONT_CARD: StorefrontCard = DEFAULT_STOREFRONT_CARDS[0] as StorefrontCard;

export interface HeroCardTile {
  value: string;
  label: string;
}

/** Три плитки героя: интернет, минуты, СМС (у безлимита — «∞»). */
export function heroCardTiles(card: StorefrontCard): HeroCardTile[] {
  return [
    {
      value: card.internetUnlimited ? '∞' : `${card.internetGb} ГБ`,
      label: 'интернет',
    },
    {
      value: card.minutesUnlimited ? '∞' : String(card.minutes),
      label: 'минут',
    },
    {
      value: card.smsUnlimited ? '∞' : String(card.sms),
      label: 'СМС',
    },
  ];
}
