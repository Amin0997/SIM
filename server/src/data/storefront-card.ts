import type { StorefrontCard } from '../types.js';

/**
 * Заглушка карточки на главной: именно её видит посетитель, пока админ не
 * заполнил карточку в разделе «Витрина». Значения совпадают с прежней
 * статичной вёрсткой героя (номер + пакеты), поэтому главная не «ломается»
 * после обновления.
 */
export const DEFAULT_STOREFRONT_CARD: Omit<StorefrontCard, 'updatedAt'> = {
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
};

/** Свежая копия заглушки с текущей датой обновления. */
export function createDefaultStorefrontCard(now = new Date().toISOString()): StorefrontCard {
  return { ...DEFAULT_STOREFRONT_CARD, updatedAt: now };
}
