/**
 * Сиды MegaTon — портированы из app/src/data/seed-numbers.ts и seed-tariffs.ts.
 * Формат получения (format/formats) удалён: любой номер/тариф доступен
 * и как eSIM, и в салоне МегаФона. Остальные поля — как в источнике.
 */
import type { PhoneNumber, Tariff } from '../types.js';

export const SEED_NUMBERS: PhoneNumber[] = [
  {
    "id": "megafon-9999999",
    "number": "+7 925 999-99-99",
    "digits": "9259999999",
    "suffix": "9999",
    "basePrice": 17900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "девятки",
      "повторяющиеся цифры",
      "топ"
    ],
    "description": "Четыре девятки подряд — номер, который запоминают с первого раза.",
    "active": true,
    "createdAt": "2025-02-04T10:00:00.000Z",
    "popular": true
  },
  {
    "id": "megafon-3333333",
    "number": "+7 926 333-33-33",
    "digits": "9263333333",
    "suffix": "3333",
    "basePrice": 12900,
    "discountPercent": 17,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "тройки",
      "повторяющиеся цифры",
      "топ"
    ],
    "description": "Ровные тройки на eSIM: подключение за пять минут без визита в салон.",
    "active": true,
    "createdAt": "2025-02-04T10:05:00.000Z",
    "popular": true
  },
  {
    "id": "megafon-0000000",
    "number": "+7 931 000-00-00",
    "digits": "9310000000",
    "suffix": "0000",
    "basePrice": 14900,
    "discountPercent": 20,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "нули",
      "круглые",
      "топ"
    ],
    "description": "Круглый номер с четырьмя нулями — классика для бизнеса.",
    "active": true,
    "createdAt": "2025-02-05T09:30:00.000Z",
    "popular": true
  },
  {
    "id": "megafon-2345678",
    "number": "+7 926 234-56-78",
    "digits": "9262345678",
    "suffix": "5678",
    "basePrice": 9900,
    "discountPercent": 23,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "лесенка",
      "порядок цифр"
    ],
    "description": "Лесенка 2-3-4-5-6-7-8: цифры идут по порядку.",
    "active": true,
    "createdAt": "2025-02-06T12:10:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-3003300",
    "number": "+7 933 300-33-00",
    "digits": "9333003300",
    "suffix": "3300",
    "basePrice": 4900,
    "discountPercent": 28,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "тройки",
      "круглые"
    ],
    "active": true,
    "createdAt": "2025-02-07T08:45:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-2100000",
    "number": "+7 938 210-00-00",
    "digits": "9382100000",
    "suffix": "0000",
    "basePrice": 5900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "круглые",
      "нули"
    ],
    "active": true,
    "createdAt": "2025-02-07T13:20:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-7777888",
    "number": "+7 922 777-78-88",
    "digits": "9227777888",
    "suffix": "7888",
    "basePrice": 3900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "семёрки",
      "восьмёрки"
    ],
    "active": true,
    "createdAt": "2025-02-08T11:00:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-4004004",
    "number": "+7 901 400-40-04",
    "digits": "9014004004",
    "suffix": "4004",
    "basePrice": 5900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "палиндром"
    ],
    "description": "Зеркальный палиндром: одинаково читается в обе стороны.",
    "active": true,
    "createdAt": "2025-02-09T09:15:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-5005005",
    "number": "+7 902 500-50-05",
    "digits": "9025005005",
    "suffix": "5005",
    "basePrice": 6900,
    "discountPercent": 23,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "пятёрки"
    ],
    "active": true,
    "createdAt": "2025-02-09T14:40:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-1001001",
    "number": "+7 925 100-10-01",
    "digits": "9251001001",
    "suffix": "1001",
    "basePrice": 6900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "круглые"
    ],
    "active": true,
    "createdAt": "2025-02-10T10:05:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-2002002",
    "number": "+7 926 200-20-02",
    "digits": "9262002002",
    "suffix": "2002",
    "basePrice": 7900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "палиндром"
    ],
    "active": true,
    "createdAt": "2025-02-10T15:30:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-3003003",
    "number": "+7 929 300-30-03",
    "digits": "9293003003",
    "suffix": "3003",
    "basePrice": 5900,
    "discountPercent": 14,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "тройки"
    ],
    "active": true,
    "createdAt": "2025-02-11T09:00:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-4565432",
    "number": "+7 932 456-54-32",
    "digits": "9324565432",
    "suffix": "5432",
    "basePrice": 4900,
    "discountPercent": 23,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "лесенка"
    ],
    "active": true,
    "createdAt": "2025-02-11T16:10:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-1232123",
    "number": "+7 931 123-21-23",
    "digits": "9311232123",
    "suffix": "2123",
    "basePrice": 3900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "зеркальные",
    "tags": [
      "зеркальный",
      "палиндром"
    ],
    "active": true,
    "createdAt": "2025-02-12T08:25:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-8800880",
    "number": "+7 933 880-08-80",
    "digits": "9338800880",
    "suffix": "0880",
    "basePrice": 4900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "восьмёрки",
      "круглые"
    ],
    "active": true,
    "createdAt": "2025-02-12T13:00:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-7000707",
    "number": "+7 937 700-07-07",
    "digits": "9377000707",
    "suffix": "0707",
    "basePrice": 3900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "семёрки",
      "повторяющиеся цифры"
    ],
    "active": true,
    "createdAt": "2025-02-13T10:45:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-1112233",
    "number": "+7 938 111-22-33",
    "digits": "9381112233",
    "suffix": "2233",
    "basePrice": 5900,
    "discountPercent": 14,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "единицы",
      "пары"
    ],
    "active": true,
    "createdAt": "2025-02-13T15:15:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-5555555",
    "number": "+7 920 555-55-55",
    "digits": "9205555555",
    "suffix": "5555",
    "basePrice": 9990,
    "discountPercent": 22,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "пятёрки",
      "повторяющиеся цифры"
    ],
    "active": true,
    "createdAt": "2025-02-14T09:35:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-7777777",
    "number": "+7 925 777-77-77",
    "digits": "9257777777",
    "suffix": "7777",
    "basePrice": 24900,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "красивые",
    "tags": [
      "семёрки",
      "повторяющиеся цифры",
      "топ"
    ],
    "description": "Самый статусный номер каталога: семь семёрок подряд.",
    "active": true,
    "createdAt": "2025-02-14T12:00:00.000Z",
    "popular": true
  },
  {
    "id": "megafon-9034217",
    "number": "+7 920 903-42-17",
    "digits": "9209034217",
    "suffix": "4217",
    "basePrice": 890,
    "discountPercent": 26,
    "manualPrice": null,
    "category": "простые",
    "tags": [
      "обычный номер"
    ],
    "active": true,
    "createdAt": "2025-02-15T11:20:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-6403825",
    "number": "+7 923 640-38-25",
    "digits": "9236403825",
    "suffix": "3825",
    "basePrice": 1490,
    "discountPercent": 24,
    "manualPrice": null,
    "category": "простые",
    "tags": [
      "обычный номер"
    ],
    "active": true,
    "createdAt": "2025-02-15T14:00:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-2087361",
    "number": "+7 924 208-73-61",
    "digits": "9242087361",
    "suffix": "7361",
    "basePrice": 590,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "простые",
    "tags": [
      "обычный номер"
    ],
    "active": true,
    "createdAt": "2025-02-16T09:10:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-4012345",
    "number": "+7 923 401-23-45",
    "digits": "9234012345",
    "suffix": "2345",
    "basePrice": 1190,
    "discountPercent": 0,
    "manualPrice": null,
    "category": "простые",
    "tags": [
      "обычный номер",
      "лесенка"
    ],
    "active": true,
    "createdAt": "2025-02-16T13:45:00.000Z",
    "popular": false
  },
  {
    "id": "megafon-6789012",
    "number": "+7 924 678-90-12",
    "digits": "9246789012",
    "suffix": "9012",
    "basePrice": 890,
    "discountPercent": 26,
    "manualPrice": null,
    "category": "простые",
    "tags": [
      "обычный номер",
      "бюджетный"
    ],
    "active": true,
    "createdAt": "2025-02-17T10:30:00.000Z",
    "popular": false
  }
];

export const SEED_TARIFFS: Tariff[] = [
  {
    "id": "mf-lite",
    "name": "МегаФон Лайт",
    "price": 350,
    "oldPrice": null,
    "description": "Спокойный тариф для второго номера и тех, кто почти всегда на Wi-Fi: 8 ГБ и 300 минут. eSIM приходит на почту — ехать никуда не нужно.",
    "packages": [
      {
        "id": "mf-lite-main",
        "title": "Основной пакет",
        "internetGb": 8,
        "minutes": 300,
        "socialUnlimited": false,
        "sms": 300
      }
    ],
    "categories": ["calls"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-20T09:00:00.000Z"
  },
  {
    "id": "mf-start",
    "name": "МегаФон Старт",
    "price": 450,
    "oldPrice": null,
    "description": "Первый полноценный тариф: 15 ГБ, 400 минут и безлимитный WhatsApp. Подключается как eSIM или выдаётся в салоне оператора — как удобнее.",
    "packages": [
      {
        "id": "mf-start-main",
        "title": "Основной пакет",
        "internetGb": 15,
        "minutes": 400,
        "socialUnlimited": true,
        "sms": 300
      }
    ],
    "categories": ["calls"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-21T09:00:00.000Z"
  },
  {
    "id": "mf-optimum",
    "name": "МегаФон Оптимум",
    "price": 599,
    "oldPrice": null,
    "description": "Середина линейки: 30 ГБ интернета, 600 минут и безлимит на соцсети. Подходит и для работы, и для личного номера одновременно.",
    "packages": [
      {
        "id": "mf-optimum-main",
        "title": "Основной пакет",
        "internetGb": 30,
        "minutes": 600,
        "socialUnlimited": true,
        "sms": 300
      },
      {
        "id": "mf-optimum-turbo",
        "title": "Турбо-гигабайты",
        "internetGb": 20,
        "minutes": 0,
        "socialUnlimited": false,
        "priceAddon": 150,
        "sms": 0
      }
    ],
    "categories": ["internet"],
    "popular": true,
    "active": true,
    "createdAt": "2025-01-22T09:00:00.000Z"
  },
  {
    "id": "mf-comfort",
    "name": "МегаФон Комфорт",
    "price": 790,
    "oldPrice": null,
    "description": "Для тех, кто много звонит: 40 ГБ, 1000 минут и безлимит на соцсети. SIM-карту забирают в салоне оператора — без ожидания доставки.",
    "packages": [
      {
        "id": "mf-comfort-main",
        "title": "Основной пакет",
        "internetGb": 40,
        "minutes": 1000,
        "socialUnlimited": true,
        "sms": 300
      }
    ],
    "categories": ["calls", "internet"],
    "popular": true,
    "active": true,
    "createdAt": "2025-01-23T09:00:00.000Z"
  },
  {
    "id": "mf-max",
    "name": "МегаФон Максимум",
    "price": 990,
    "oldPrice": null,
    "description": "Для удалённой работы и поездок: 60 ГБ, 1500 минут и безлимит на видео и соцсети. Номер можно перенести от другого оператора бесплатно.",
    "packages": [
      {
        "id": "mf-max-main",
        "title": "Основной пакет",
        "internetGb": 60,
        "minutes": 1500,
        "socialUnlimited": true,
        "sms": 300
      },
      {
        "id": "mf-max-video",
        "title": "Безлимит на видео",
        "internetGb": 0,
        "minutes": 0,
        "socialUnlimited": false,
        "priceAddon": 99,
        "sms": 0
      }
    ],
    "categories": ["calls", "internet"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-24T09:00:00.000Z"
  },
  {
    "id": "mf-unlim",
    "name": "МегаФон Безлимитище",
    "price": 1190,
    "oldPrice": null,
    "description": "Максимальная комплектация: интернет и звонки без ограничений. Для тех, кто смотрит сериалы в дороге и раздаёт интернет на ноутбук.",
    "packages": [
      {
        "id": "mf-unlim-main",
        "title": "Основной пакет",
        "internetGb": "Безлимит",
        "minutes": "Безлимит",
        "socialUnlimited": true,
        "sms": "Безлимит"
      }
    ],
    "categories": ["calls", "internet"],
    "popular": true,
    "active": true,
    "createdAt": "2025-01-25T09:00:00.000Z"
  },
  {
    "id": "mf-family",
    "name": "МегаФон Семья",
    "price": 1390,
    "oldPrice": null,
    "description": "Один счёт на всю семью: до 4 номеров, 50 ГБ на каждого и безлимитные звонки внутри семьи. SIM-карты выдаём в салоне оператора.",
    "packages": [
      {
        "id": "mf-family-main",
        "title": "Пакет на каждого участника",
        "internetGb": 50,
        "minutes": "Безлимит",
        "socialUnlimited": true,
        "sms": "Безлимит"
      },
      {
        "id": "mf-family-extra",
        "title": "Дополнительный номер",
        "internetGb": 0,
        "minutes": 0,
        "socialUnlimited": false,
        "priceAddon": 199,
        "sms": 0
      }
    ],
    "categories": ["calls", "internet"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-26T09:00:00.000Z"
  },
  {
    "id": "mf-family-s",
    "name": "МегаФон Семья Лайт",
    "price": 890,
    "oldPrice": null,
    "description": "Семейный тариф без переплаты: 30 ГБ, 800 минут и безлимит на соцсети. До трёх дополнительных номеров на одном счёте.",
    "packages": [
      {
        "id": "mf-family-s-main",
        "title": "Основной пакет",
        "internetGb": 30,
        "minutes": 800,
        "socialUnlimited": true,
        "sms": 300
      }
    ],
    "categories": ["calls", "internet"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-27T09:00:00.000Z"
  },
  {
    "id": "mf-router",
    "name": "МегаФон Для роутера",
    "price": 690,
    "oldPrice": null,
    "description": "Интернет-тариф для 4G-роутера: 60 ГБ трафика и раздача на любое число устройств. Минуты — только для экстренных звонков.",
    "packages": [
      {
        "id": "mf-router-main",
        "title": "Основной пакет",
        "internetGb": 60,
        "minutes": 100,
        "socialUnlimited": false,
        "sms": 300
      }
    ],
    "categories": ["internet", "devices"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-28T09:00:00.000Z"
  },
  {
    "id": "mf-tablet",
    "name": "МегаФон Для планшета",
    "price": 490,
    "oldPrice": null,
    "description": "Для планшета и второго устройства: 30 ГБ и 200 минут. eSIM ставится за пять минут — пластик не нужен.",
    "packages": [
      {
        "id": "mf-tablet-main",
        "title": "Основной пакет",
        "internetGb": 30,
        "minutes": 200,
        "socialUnlimited": false,
        "sms": 300
      }
    ],
    "categories": ["internet", "devices"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-29T09:00:00.000Z"
  },
  {
    "id": "mf-kids",
    "name": "МегаФон Детский",
    "price": 300,
    "oldPrice": null,
    "description": "Номер для ребёнка с родительским контролем и безлимитом внутри сети МегаФон. 10 ГБ хватит на карты, музыку и мессенджеры.",
    "packages": [
      {
        "id": "mf-kids-main",
        "title": "Основной пакет",
        "internetGb": 10,
        "minutes": 300,
        "socialUnlimited": false,
        "sms": 300
      }
    ],
    "categories": ["devices"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-30T09:00:00.000Z"
  },
  {
    "id": "mf-premium",
    "name": "МегаФон Премиум",
    "price": 1490,
    "oldPrice": null,
    "description": "Всё включено без оговорок: интернет и минуты без ограничений, приоритетная поддержка МегаФона и подписки в комплекте.",
    "packages": [
      {
        "id": "mf-premium-main",
        "title": "Основной пакет",
        "internetGb": "Безлимит",
        "minutes": "Безлимит",
        "socialUnlimited": true,
        "sms": "Безлимит"
      },
      {
        "id": "mf-premium-concierge",
        "title": "Консьерж 24/7",
        "internetGb": 0,
        "minutes": 0,
        "socialUnlimited": false,
        "priceAddon": 299,
        "sms": 0
      }
    ],
    "categories": ["calls", "internet"],
    "popular": false,
    "active": true,
    "createdAt": "2025-01-31T09:00:00.000Z"
  }
];
