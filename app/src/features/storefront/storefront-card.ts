import type { StorefrontCard } from '@/types';

/**
 * Заглушка карточки на главной — то, что видит посетитель, пока карточка не
 * заполнена в админке (или её показ выключен). Значения повторяют прежнюю
 * статичную вёрстку героя, чтобы главная не «прыгала» после загрузки данных.
 */
export const DEFAULT_STOREFRONT_CARD: StorefrontCard = {
  number: '+7 999 777-77-77',
  digits: '9997777777',
  tariffName: 'МегаФон Оптимум',
  tariffPrice: 599,
  internetGb: 30,
  internetUnlimited: false,
  minutes: 600,
  minutesUnlimited: false,
  socialUnlimited: true,
  active: true,
  updatedAt: '1970-01-01T00:00:00.000Z',
};

export interface HeroCardTile {
  value: string;
  label: string;
}

/** Три плитки героя: интернет, минуты, соцсети (у безлимита — «∞»). */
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
      value: card.socialUnlimited ? '∞' : '—',
      label: 'соцсети',
    },
  ];
}
