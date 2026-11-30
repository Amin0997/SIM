import type { Tariff } from '@/types';

/**
 * Стартовая линейка тарифов МегаФона (сиды).
 * Тарифы — вторичный продукт: 12 позиций, у части есть дополнительные пакеты.
 */
export const SEED_TARIFFS: Tariff[] = [
  {
    id: 'mf-lite',
    name: 'МегаФон Лайт',
    price: 350,
    oldPrice: null,
    description:
      'Спокойный тариф для второго номера и тех, кто почти всегда на Wi-Fi: 8 ГБ и 300 минут. eSIM приходит на почту — ехать никуда не нужно.',
    packages: [
      {
        id: 'mf-lite-main',
        title: 'Основной пакет',
        internetGb: 8,
        minutes: 300,
        socialUnlimited: false,
      },
    ],
    formats: ['eSIM'],
    popular: false,
    active: true,
    createdAt: '2025-01-20T09:00:00.000Z',
  },
  {
    id: 'mf-start',
    name: 'МегаФон Старт',
    price: 450,
    oldPrice: null,
    description:
      'Первый полноценный тариф: 15 ГБ, 400 минут и безлимитный WhatsApp. Подключается как eSIM или выдаётся в салоне оператора — как удобнее.',
    packages: [
      {
        id: 'mf-start-main',
        title: 'Основной пакет',
        internetGb: 15,
        minutes: 400,
        socialUnlimited: true,
      },
    ],
    formats: ['eSIM', 'салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-21T09:00:00.000Z',
  },
  {
    id: 'mf-optimum',
    name: 'МегаФон Оптимум',
    price: 599,
    oldPrice: null,
    description:
      'Середина линейки: 30 ГБ интернета, 600 минут и безлимит на соцсети. Подходит и для работы, и для личного номера одновременно.',
    packages: [
      {
        id: 'mf-optimum-main',
        title: 'Основной пакет',
        internetGb: 30,
        minutes: 600,
        socialUnlimited: true,
      },
      {
        id: 'mf-optimum-turbo',
        title: 'Турбо-гигабайты',
        internetGb: 20,
        minutes: 0,
        socialUnlimited: false,
        priceAddon: 150,
      },
    ],
    formats: ['eSIM', 'салон'],
    popular: true,
    active: true,
    createdAt: '2025-01-22T09:00:00.000Z',
  },
  {
    id: 'mf-comfort',
    name: 'МегаФон Комфорт',
    price: 790,
    oldPrice: null,
    description:
      'Для тех, кто много звонит: 40 ГБ, 1000 минут и безлимит на соцсети. SIM-карту забирают в салоне оператора — без ожидания доставки.',
    packages: [
      {
        id: 'mf-comfort-main',
        title: 'Основной пакет',
        internetGb: 40,
        minutes: 1000,
        socialUnlimited: true,
      },
    ],
    formats: ['салон'],
    popular: true,
    active: true,
    createdAt: '2025-01-23T09:00:00.000Z',
  },
  {
    id: 'mf-max',
    name: 'МегаФон Максимум',
    price: 990,
    oldPrice: null,
    description:
      'Для удалённой работы и поездок: 60 ГБ, 1500 минут и безлимит на видео и соцсети. Номер можно перенести от другого оператора бесплатно.',
    packages: [
      {
        id: 'mf-max-main',
        title: 'Основной пакет',
        internetGb: 60,
        minutes: 1500,
        socialUnlimited: true,
      },
      {
        id: 'mf-max-video',
        title: 'Безлимит на видео',
        internetGb: 0,
        minutes: 0,
        socialUnlimited: false,
        priceAddon: 99,
      },
    ],
    formats: ['eSIM', 'салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-24T09:00:00.000Z',
  },
  {
    id: 'mf-unlim',
    name: 'МегаФон Безлимитище',
    price: 1190,
    oldPrice: null,
    description:
      'Максимальная комплектация: интернет и звонки без ограничений. Для тех, кто смотрит сериалы в дороге и раздаёт интернет на ноутбук.',
    packages: [
      {
        id: 'mf-unlim-main',
        title: 'Основной пакет',
        internetGb: 'Безлимит',
        minutes: 'Безлимит',
        socialUnlimited: true,
      },
    ],
    formats: ['eSIM'],
    popular: true,
    active: true,
    createdAt: '2025-01-25T09:00:00.000Z',
  },
  {
    id: 'mf-family',
    name: 'МегаФон Семья',
    price: 1390,
    oldPrice: null,
    description:
      'Один счёт на всю семью: до 4 номеров, 50 ГБ на каждого и безлимитные звонки внутри семьи. SIM-карты выдаём в салоне оператора.',
    packages: [
      {
        id: 'mf-family-main',
        title: 'Пакет на каждого участника',
        internetGb: 50,
        minutes: 'Безлимит',
        socialUnlimited: true,
      },
      {
        id: 'mf-family-extra',
        title: 'Дополнительный номер',
        internetGb: 0,
        minutes: 0,
        socialUnlimited: false,
        priceAddon: 199,
      },
    ],
    formats: ['салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-26T09:00:00.000Z',
  },
  {
    id: 'mf-family-s',
    name: 'МегаФон Семья Лайт',
    price: 890,
    oldPrice: null,
    description:
      'Семейный тариф без переплаты: 30 ГБ, 800 минут и безлимит на соцсети. До трёх дополнительных номеров на одном счёте.',
    packages: [
      {
        id: 'mf-family-s-main',
        title: 'Основной пакет',
        internetGb: 30,
        minutes: 800,
        socialUnlimited: true,
      },
    ],
    formats: ['eSIM', 'салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-27T09:00:00.000Z',
  },
  {
    id: 'mf-router',
    name: 'МегаФон Для роутера',
    price: 690,
    oldPrice: null,
    description:
      'Интернет-тариф для 4G-роутера: 60 ГБ трафика и раздача на любое число устройств. Минуты — только для экстренных звонков.',
    packages: [
      {
        id: 'mf-router-main',
        title: 'Основной пакет',
        internetGb: 60,
        minutes: 100,
        socialUnlimited: false,
      },
    ],
    formats: ['салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-28T09:00:00.000Z',
  },
  {
    id: 'mf-tablet',
    name: 'МегаФон Для планшета',
    price: 490,
    oldPrice: null,
    description:
      'Для планшета и второго устройства: 30 ГБ и 200 минут. eSIM ставится за пять минут — пластик не нужен.',
    packages: [
      {
        id: 'mf-tablet-main',
        title: 'Основной пакет',
        internetGb: 30,
        minutes: 200,
        socialUnlimited: false,
      },
    ],
    formats: ['eSIM'],
    popular: false,
    active: true,
    createdAt: '2025-01-29T09:00:00.000Z',
  },
  {
    id: 'mf-kids',
    name: 'МегаФон Детский',
    price: 300,
    oldPrice: null,
    description:
      'Номер для ребёнка с родительским контролем и безлимитом внутри сети МегаФон. 10 ГБ хватит на карты, музыку и мессенджеры.',
    packages: [
      {
        id: 'mf-kids-main',
        title: 'Основной пакет',
        internetGb: 10,
        minutes: 300,
        socialUnlimited: false,
      },
    ],
    formats: ['eSIM'],
    popular: false,
    active: true,
    createdAt: '2025-01-30T09:00:00.000Z',
  },
  {
    id: 'mf-premium',
    name: 'МегаФон Премиум',
    price: 1490,
    oldPrice: null,
    description:
      'Всё включено без оговорок: интернет и минуты без ограничений, приоритетная поддержка МегаФона и подписки в комплекте.',
    packages: [
      {
        id: 'mf-premium-main',
        title: 'Основной пакет',
        internetGb: 'Безлимит',
        minutes: 'Безлимит',
        socialUnlimited: true,
      },
      {
        id: 'mf-premium-concierge',
        title: 'Консьерж 24/7',
        internetGb: 0,
        minutes: 0,
        socialUnlimited: false,
        priceAddon: 299,
      },
    ],
    formats: ['eSIM', 'салон'],
    popular: false,
    active: true,
    createdAt: '2025-01-31T09:00:00.000Z',
  },
];

export const seedTariffs = SEED_TARIFFS;
