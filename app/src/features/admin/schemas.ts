import { z } from 'zod';
import { CATEGORY_OPTIONS, FORMAT_OPTIONS } from '@/features/admin/constants';
import type { PhoneNumber, SimFormat, Tariff, TariffPackage } from '@/types';
import {
  createId,
  digitsFromPhone,
  formatPhoneDigits,
  nowIso,
} from '@/lib/utils';

/* --------------------------------- номера -------------------------------- */

/** Строка с необязательным целым неотрицательным числом (пустая = не задано). */
const optionalMoney = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d+$/.test(value), 'Введите целое число');

export const numberFormSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1, 'Введите номер телефона')
    .refine(
      (value) => digitsFromPhone(value).length === 10,
      'В номере должно быть 10 цифр после +7, например +7 (999) 777-77-77',
    ),
  category: z.enum(CATEGORY_OPTIONS, { error: 'Выберите категорию' }),
  format: z.enum(FORMAT_OPTIONS, { error: 'Выберите формат' }),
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
});

export type NumberFormValues = z.infer<typeof numberFormSchema>;

export const EMPTY_NUMBER_FORM: NumberFormValues = {
  number: '',
  category: 'красивые',
  format: 'eSIM',
  basePrice: 4900,
  discountPercent: 0,
  manualPrice: '',
  tags: '',
  description: '',
  active: true,
};

/** Форма ↔ PhoneNumber. */
export function numberToFormValues(numberDoc: PhoneNumber): NumberFormValues {
  return {
    number: numberDoc.number,
    category: numberDoc.category,
    format: numberDoc.format,
    basePrice: numberDoc.basePrice,
    discountPercent: numberDoc.discountPercent,
    manualPrice: numberDoc.manualPrice === null ? '' : String(numberDoc.manualPrice),
    tags: numberDoc.tags.join(', '),
    description: numberDoc.description ?? '',
    active: numberDoc.active,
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

export function numberFormToPayload(
  values: NumberFormValues,
  existing?: PhoneNumber,
): PhoneNumber {
  const digits = digitsFromPhone(values.number);
  return {
    id: existing?.id ?? createId('megaton'),
    number: formatPhoneDigits(digits),
    digits,
    suffix: digits.slice(-4),
    basePrice: Math.max(0, Math.round(values.basePrice)),
    discountPercent: Math.min(90, Math.max(0, Math.round(values.discountPercent))),
    manualPrice:
      values.manualPrice.trim() === '' ? null : Math.max(0, Math.round(Number(values.manualPrice))),
    format: values.format,
    category: values.category,
    tags: parseTags(values.tags),
    description: values.description.trim() || undefined,
    active: values.active,
    createdAt: existing?.createdAt ?? nowIso(),
  };
}

/* -------------------------------- тарифы --------------------------------- */

const packageFormSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, 'Название пакета обязательно'),
  internetUnlimited: z.boolean(),
  internetGb: z.number({ error: 'Укажите ГБ' }).min(0, 'Не может быть отрицательным'),
  minutesUnlimited: z.boolean(),
  minutes: z.number({ error: 'Укажите минуты' }).min(0, 'Не может быть отрицательным'),
  socialUnlimited: z.boolean(),
  priceAddon: z.number({ error: 'Укажите доплату' }).min(0, 'Не может быть отрицательной'),
});

export type TariffPackageFormValues = z.infer<typeof packageFormSchema>;

export const tariffFormSchema = z.object({
  name: z.string().trim().min(2, 'Название тарифа — минимум 2 символа').max(80, 'Слишком длинное название'),
  price: z
    .number({ error: 'Укажите цену' })
    .int('Цена — целое число рублей')
    .min(1, 'Цена должна быть больше нуля')
    .max(1_000_000, 'Слишком большая цена'),
  oldPrice: optionalMoney,
  description: z.string().max(900, 'Описание не длиннее 900 символов'),
  formats: z
    .array(z.enum(FORMAT_OPTIONS))
    .min(1, 'Выберите хотя бы один формат получения'),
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
    socialUnlimited: false,
    priceAddon: 0,
  };
}

export const EMPTY_TARIFF_FORM: TariffFormValues = {
  name: '',
  price: 590,
  oldPrice: '',
  description: '',
  formats: ['eSIM'],
  popular: false,
  active: true,
  packages: [createEmptyPackage()],
};

function packageToFormValues(pkg: TariffPackage): TariffPackageFormValues {
  return {
    id: pkg.id,
    title: pkg.title,
    internetUnlimited: pkg.internetGb === 'Безлимит',
    internetGb: pkg.internetGb === 'Безлимит' ? 0 : pkg.internetGb,
    minutesUnlimited: pkg.minutes === 'Безлимит',
    minutes: pkg.minutes === 'Безлимит' ? 0 : pkg.minutes,
    socialUnlimited: pkg.socialUnlimited,
    priceAddon: pkg.priceAddon ?? 0,
  };
}

export function tariffToFormValues(tariff: Tariff): TariffFormValues {
  return {
    name: tariff.name,
    price: tariff.price,
    oldPrice: tariff.oldPrice === null ? '' : String(tariff.oldPrice),
    description: tariff.description,
    formats: tariff.formats,
    popular: tariff.popular,
    active: tariff.active,
    packages: tariff.packages.map(packageToFormValues),
  };
}

export function packageFormToPayload(pkg: TariffPackageFormValues): TariffPackage {
  return {
    id: pkg.id,
    title: pkg.title.trim(),
    internetGb: pkg.internetUnlimited ? 'Безлимит' : Math.max(0, Math.round(pkg.internetGb)),
    minutes: pkg.minutesUnlimited ? 'Безлимит' : Math.max(0, Math.round(pkg.minutes)),
    socialUnlimited: pkg.socialUnlimited,
    priceAddon: pkg.priceAddon > 0 ? Math.round(pkg.priceAddon) : undefined,
  };
}

export function tariffFormToPayload(
  values: TariffFormValues,
  existing?: Tariff,
): Tariff {
  const formats = Array.from(new Set<SimFormat>(values.formats));
  return {
    id: existing?.id ?? createId('tariff'),
    name: values.name.trim(),
    price: Math.max(0, Math.round(values.price)),
    oldPrice:
      values.oldPrice.trim() === '' ? null : Math.max(0, Math.round(Number(values.oldPrice))),
    description: values.description.trim(),
    packages: values.packages.map(packageFormToPayload),
    formats,
    popular: values.popular,
    active: values.active,
    createdAt: existing?.createdAt ?? nowIso(),
  };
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
