import { z } from 'zod';
import { type AdminSort } from '@/features/admin/constants';
import {
  TARIFF_CATEGORIES,
  type PhoneNumber,
  type StorefrontCard,
  type Tariff,
  type TariffCategory,
} from '@/types';
import type {
  NumberInput,
  NumberPatch,
  StorefrontCardInput,
  TariffInput,
  TariffPackageInput,
} from '@/api/types';
import { createId, digitsFromPhone, finalNumberPrice, formatPhoneDigits, numberDiscountPercent } from '@/lib/utils';

/* --------------------------------- номера -------------------------------- */

/** Строка с необязательным целым неотрицательным числом (пустая = не задано). */
const optionalMoney = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d+$/.test(value), 'Введите целое число');

/**
 * Форма номера. Поля «Формат» нет: номер всегда доступен и как eSIM, и в салоне.
 */
export const numberFormSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1, 'Введите номер телефона')
    .refine(
      (value) => digitsFromPhone(value).length === 10,
      'В номере должно быть 10 цифр после +7, например +7 (999) 777-77-77',
    ),
  category: z
    .string()
    .trim()
    .min(1, 'Выберите категорию — если списка нет, создайте её в разделе «Категории»')
    .max(40, 'Слишком длинное название категории'),
  basePrice: z
    .number({ error: 'Укажите базовую цену' })
    .int('Цена — целое число рублей')
    .min(0, 'Цена не может быть отрицательной')
    .max(10_000_000, 'Слишком большая цена'),
  discountPercent: z
    .number({ error: 'Укажите скидку' })
    .int('Скидка — целое число процентов')
    .min(0, 'Скидка от 0%')
    .max(90, 'Максимальная скидка — 90%'),
  manualPrice: optionalMoney,
  tags: z.string(),
  description: z.string().max(600, 'Описание не длиннее 600 символов'),
  active: z.boolean(),
  /** Популярный номер недели: показывается в блоке на главной. */
  popular: z.boolean(),
});

export type NumberFormValues = z.infer<typeof numberFormSchema>;

export const EMPTY_NUMBER_FORM: NumberFormValues = {
  number: '',
  category: '',
  basePrice: 4900,
  discountPercent: 0,
  manualPrice: '',
  tags: '',
  description: '',
  active: true,
  popular: false,
};

/** Форма ↔ PhoneNumber из API. */
export function numberToFormValues(numberDoc: PhoneNumber): NumberFormValues {
  return {
    number: numberDoc.number,
    category: numberDoc.category,
    basePrice: numberDoc.basePrice,
    discountPercent: numberDoc.discountPercent,
    manualPrice: numberDoc.manualPrice === null ? '' : String(numberDoc.manualPrice),
    tags: numberDoc.tags.join(', '),
    description: numberDoc.description ?? '',
    active: numberDoc.active,
    popular: numberDoc.popular,
  };
}

export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  return input
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => {
      if (!tag || seen.has(tag.toLowerCase())) return false;
      seen.add(tag.toLowerCase());
      return true;
    });
}

/** Нормализованные 10 цифр номера для отправки на сервер. */
export function numberDigitsFromForm(values: NumberFormValues): string {
  return digitsFromPhone(values.number);
}

/** Тело POST /api/numbers: id и createdAt назначает сервер. */
export function numberFormToPayload(values: NumberFormValues): NumberInput {
  const digits = numberDigitsFromForm(values);
  return {
    number: formatPhoneDigits(digits),
    basePrice: Math.max(0, Math.round(values.basePrice)),
    discountPercent: Math.min(90, Math.max(0, Math.round(values.discountPercent))),
    manualPrice:
      values.manualPrice.trim() === ''
        ? null
        : Math.max(0, Math.round(Number(values.manualPrice))),
    category: values.category,
    tags: parseTags(values.tags),
    description: values.description.trim(),
    active: values.active,
    popular: values.popular,
  };
}

/** Тело PATCH /api/numbers/:id — меняем только изменившиеся поля. */
export function numberFormToPatch(
  values: NumberFormValues,
  existing: PhoneNumber,
): NumberPatch {
  const payload = numberFormToPayload(values);
  const current = numberToFormValues(existing);
  const patch: NumberPatch = {};

  if (digitsFromPhone(current.number) !== digitsFromPhone(values.number)) {
    patch.number = payload.number;
  }
  if (current.category !== values.category) patch.category = payload.category;
  if (current.basePrice !== payload.basePrice) patch.basePrice = payload.basePrice;
  if (current.discountPercent !== payload.discountPercent) {
    patch.discountPercent = payload.discountPercent;
  }
  if (current.manualPrice !== values.manualPrice.trim()) patch.manualPrice = payload.manualPrice;
  if (parseTags(current.tags).join(',') !== payload.tags.join(',')) patch.tags = payload.tags;
  if (values.description.trim() !== current.description.trim()) {
    patch.description = payload.description;
  }
  if (current.active !== payload.active) patch.active = payload.active;
  if (current.popular !== payload.popular) patch.popular = payload.popular;

  return patch;
}

/* -------------------------------- тарифы --------------------------------- */

const packageFormSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, 'Название пакета обязательно'),
  internetUnlimited: z.boolean(),
  internetGb: z.number({ error: 'Укажите ГБ' }).min(0, 'Не может быть отрицательным'),
  minutesUnlimited: z.boolean(),
  minutes: z.number({ error: 'Укажите минуты' }).min(0, 'Не может быть отрицательным'),
  smsUnlimited: z.boolean(),
  sms: z.number({ error: 'Укажите СМС' }).min(0, 'Не может быть отрицательным'),
  socialUnlimited: z.boolean(),
  priceAddon: z.number({ error: 'Укажите доплату' }).min(0, 'Не может быть отрицательной'),
});

export type TariffPackageFormValues = z.infer<typeof packageFormSchema>;

const tariffCategorySchema = z.enum(['calls', 'internet', 'devices']);

/** Форма тарифа. Поля «Форматы получения» нет — тариф подключается и так, и так. */
export const tariffFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Название тарифа — минимум 2 символа')
    .max(80, 'Слишком длинное название'),
  price: z
    .number({ error: 'Укажите цену' })
    .int('Цена — целое число рублей')
    .min(1, 'Цена должна быть больше нуля')
    .max(1_000_000, 'Слишком большая цена'),
  oldPrice: optionalMoney,
  description: z.string().max(900, 'Описание не длиннее 900 символов'),
  categories: z.array(tariffCategorySchema),
  popular: z.boolean(),
  active: z.boolean(),
  packages: z.array(packageFormSchema).min(1, 'Добавьте хотя бы один пакет'),
});

export type TariffFormValues = z.infer<typeof tariffFormSchema>;

export function createEmptyPackage(title = 'Основной пакет'): TariffPackageFormValues {
  return {
    id: createId('pkg'),
    title,
    internetUnlimited: false,
    internetGb: 10,
    minutesUnlimited: false,
    minutes: 300,
    smsUnlimited: false,
    sms: 300,
    socialUnlimited: false,
    priceAddon: 0,
  };
}

export function createEmptyTariffForm(): TariffFormValues {
  return {
    name: '',
    price: 590,
    oldPrice: '',
    description: '',
    categories: [],
    popular: false,
    active: true,
    packages: [createEmptyPackage()],
  };
}

export const EMPTY_TARIFF_FORM: TariffFormValues = createEmptyTariffForm();

function packageToFormValues(pkg: Tariff['packages'][number]): TariffPackageFormValues {
  return {
    id: pkg.id,
    title: pkg.title,
    internetUnlimited: pkg.internetGb === 'Безлимит',
    internetGb: pkg.internetGb === 'Безлимит' ? 0 : pkg.internetGb,
    minutesUnlimited: pkg.minutes === 'Безлимит',
    minutes: pkg.minutes === 'Безлимит' ? 0 : pkg.minutes,
    smsUnlimited: pkg.sms === 'Безлимит',
    sms: pkg.sms === 'Безлимит' ? 0 : (pkg.sms ?? 0),
    socialUnlimited: pkg.socialUnlimited,
    priceAddon: pkg.priceAddon ?? 0,
  };
}

function normalizeCategoryList(categories: readonly TariffCategory[] | undefined): TariffCategory[] {
  if (!Array.isArray(categories)) return [];
  const set = new Set(categories);
  return TARIFF_CATEGORIES.filter((category) => set.has(category));
}

export function tariffToFormValues(tariff: Tariff): TariffFormValues {
  return {
    name: tariff.name,
    price: tariff.price,
    oldPrice: tariff.oldPrice === null ? '' : String(tariff.oldPrice),
    description: tariff.description,
    categories: normalizeCategoryList(tariff.categories),
    popular: tariff.popular,
    active: tariff.active,
    packages: tariff.packages.map(packageToFormValues),
  };
}

export function packageFormToPayload(pkg: TariffPackageFormValues): TariffPackageInput {
  return {
    id: pkg.id,
    title: pkg.title.trim(),
    internetGb: pkg.internetUnlimited ? 'Безлимит' : Math.max(0, Math.round(pkg.internetGb)),
    minutes: pkg.minutesUnlimited ? 'Безлимит' : Math.max(0, Math.round(pkg.minutes)),
    sms: pkg.smsUnlimited ? 'Безлимит' : Math.max(0, Math.round(pkg.sms)),
    socialUnlimited: pkg.socialUnlimited,
    ...(pkg.priceAddon > 0 ? { priceAddon: Math.round(pkg.priceAddon) } : {}),
  };
}

/** Тело POST /api/tariffs. */
export function tariffFormToPayload(values: TariffFormValues): TariffInput {
  return {
    name: values.name.trim(),
    price: Math.max(0, Math.round(values.price)),
    oldPrice:
      values.oldPrice.trim() === '' ? null : Math.max(0, Math.round(Number(values.oldPrice))),
    description: values.description.trim(),
    packages: values.packages.map(packageFormToPayload),
    categories: normalizeCategoryList(values.categories),
    popular: values.popular,
    active: values.active,
  };
}

/** Тело PATCH /api/tariffs/:id — только изменившиеся поля. */
export function tariffFormToPatch(values: TariffFormValues, existing: Tariff): Partial<TariffInput> {
  const payload = tariffFormToPayload(values);
  const current = tariffToFormValues(existing);
  const patch: Partial<TariffInput> = {};

  if (current.name.trim() !== payload.name) patch.name = payload.name;
  if (current.price !== payload.price) patch.price = payload.price;
  if (current.oldPrice.trim() !== values.oldPrice.trim()) patch.oldPrice = payload.oldPrice;
  if (current.description.trim() !== payload.description) patch.description = payload.description;
  if (current.categories.join(',') !== payload.categories.join(',')) {
    patch.categories = payload.categories;
  }
  if (current.popular !== payload.popular) patch.popular = payload.popular;
  if (current.active !== payload.active) patch.active = payload.active;
  const packagesChanged = JSON.stringify(payload.packages) !== current.packages.map(packageKey).join('|');
  if (packagesChanged) patch.packages = payload.packages;

  return patch;
}

/** Стабильный ключ пакета для сравнения «изменилось ли». */
function packageKey(pkg: TariffPackageFormValues): string {
  const payload = packageFormToPayload(pkg);
  return JSON.stringify(payload);
}

/* -------------------------------- витрина -------------------------------- */

/**
 * Карточка на главной (герой справа). Номер — любой, это рекламная плашка, а
 * не товар каталога. «Безлимит» — отдельные тоглы для интернета и минут, плюс
 * отдельный тогл «Безлимит на соцсети» (как просил заказчик).
 */
export const storefrontCardFormSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1, 'Введите номер телефона')
    .refine(
      (value) => digitsFromPhone(value).length === 10,
      'В номере должно быть 10 цифр после +7, например +7 (999) 777-77-77',
    ),
  tariffName: z.string().trim().max(80, 'Не длиннее 80 символов'),
  tariffPrice: optionalMoney,
  internetGb: z
    .number({ error: 'Укажите ГБ' })
    .int('Целое число ГБ')
    .min(0, 'Не может быть отрицательным')
    .max(100_000, 'Слишком большое значение'),
  internetUnlimited: z.boolean(),
  minutes: z
    .number({ error: 'Укажите минуты' })
    .int('Целое число минут')
    .min(0, 'Не может быть отрицательным')
    .max(100_000, 'Слишком большое значение'),
  minutesUnlimited: z.boolean(),
  sms: z
    .number({ error: 'Укажите СМС' })
    .int('Целое число СМС')
    .min(0, 'Не может быть отрицательным')
    .max(100_000, 'Слишком большое значение'),
  smsUnlimited: z.boolean(),
  socialUnlimited: z.boolean(),
  active: z.boolean(),
});

export type StorefrontCardFormValues = z.infer<typeof storefrontCardFormSchema>;

export const EMPTY_STOREFRONT_CARD_FORM: StorefrontCardFormValues = {
  number: '',
  tariffName: '',
  tariffPrice: '',
  internetGb: 30,
  internetUnlimited: false,
  minutes: 600,
  minutesUnlimited: false,
  sms: 300,
  smsUnlimited: false,
  socialUnlimited: true,
  active: true,
};

/** Карточка из API ↔ значения формы. */
export function storefrontCardToFormValues(card: StorefrontCard): StorefrontCardFormValues {
  return {
    number: card.number,
    tariffName: card.tariffName,
    tariffPrice: card.tariffPrice === null ? '' : String(card.tariffPrice),
    internetGb: card.internetGb,
    internetUnlimited: card.internetUnlimited,
    minutes: card.minutes,
    minutesUnlimited: card.minutesUnlimited,
    sms: card.sms,
    smsUnlimited: card.smsUnlimited,
    socialUnlimited: card.socialUnlimited,
    active: card.active,
  };
}

/** Значения формы → тело PUT /api/storefront-card (и таблицы Supabase). */
export function storefrontCardFormToPayload(
  values: StorefrontCardFormValues,
  sortOrder = 0,
): StorefrontCardInput {
  return {
    sortOrder,
    number: formatPhoneDigits(digitsFromPhone(values.number)),
    tariffName: values.tariffName.trim(),
    tariffPrice:
      values.tariffPrice.trim() === ''
        ? null
        : Math.max(0, Math.round(Number(values.tariffPrice))),
    internetGb: Math.max(0, Math.round(values.internetGb)),
    internetUnlimited: values.internetUnlimited,
    minutes: Math.max(0, Math.round(values.minutes)),
    minutesUnlimited: values.minutesUnlimited,
    sms: Math.max(0, Math.round(values.sms)),
    smsUnlimited: values.smsUnlimited,
    socialUnlimited: values.socialUnlimited,
    active: values.active,
  };
}

/* ------------------------------ сортировки ------------------------------- */

/** Сортировка списка номеров в админке. */
export function sortAdminNumbers<T extends PhoneNumber>(items: T[], sort: AdminSort): T[] {
  const result = [...items];
  switch (sort) {
    case 'price-asc':
      result.sort((a, b) => finalNumberPrice(a) - finalNumberPrice(b));
      break;
    case 'price-desc':
      result.sort((a, b) => finalNumberPrice(b) - finalNumberPrice(a));
      break;
    case 'discount':
      result.sort(
        (a, b) =>
          numberDiscountPercent(b) - numberDiscountPercent(a) ||
          finalNumberPrice(a) - finalNumberPrice(b),
      );
      break;
    default:
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return result;
}

/** Сортировка списка тарифов в админке. */
export function sortAdminTariffs<T extends Tariff>(items: T[], sort: AdminSort): T[] {
  const result = [...items];
  switch (sort) {
    case 'price-asc':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      result.sort((a, b) => b.price - a.price);
      break;
    default:
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return result;
}

/* ------------------------------ настройки -------------------------------- */

export const passwordFormSchema = z
  .object({
    current: z.string().min(1, 'Введите текущий пароль'),
    next: z.string().min(4, 'Новый пароль — минимум 4 символа'),
    repeat: z.string().min(1, 'Повторите новый пароль'),
  })
  .refine((values) => values.next === values.repeat, {
    path: ['repeat'],
    message: 'Пароли не совпадают',
  });

export type PasswordFormValues = z.infer<typeof passwordFormSchema>;
