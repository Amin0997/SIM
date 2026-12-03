import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { PhoneNumber } from '@/types';

/** Склейка tailwind-классов с разрешением конфликтов. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const rubFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 0,
});

/** 24900 -> '24 900 ₽' */
export function formatPrice(value: number): string {
  return `${rubFormatter.format(Math.round(value))} ₽`;
}

/** 24900 -> '24 900' (без валюты). */
export function formatNumber(value: number): string {
  return rubFormatter.format(Math.round(value));
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** ISO -> '12 марта 2025'. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

/** ISO -> '12.03.2025, 14:30'. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date);
}

/** Итоговая цена номера: ручная цена либо базовая со скидкой. */
export function finalNumberPrice(number: PhoneNumber): number {
  if (number.manualPrice !== null) return Math.max(0, Math.round(number.manualPrice));
  const discount = clamp(number.discountPercent, 0, 90);
  return Math.max(0, Math.round(number.basePrice * (1 - discount / 100)));
}

/** Процент скидки номера для бейджа (0, если скидки нет). */
export function numberDiscountPercent(number: PhoneNumber): number {
  if (number.manualPrice !== null && number.basePrice > 0) {
    const percent = Math.round((1 - number.manualPrice / number.basePrice) * 100);
    return clamp(percent, 0, 90);
  }
  return clamp(number.discountPercent, 0, 90);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * '+7 999 777-77-77' -> '9997777777' (10 цифр без кода страны).
 * Код страны (7 или 8) отбрасывается, только если цифр 11 — иначе номер
 * считается недозаполненным и возвращается как есть.
 */
export function digitsFromPhone(number: string): string {
  const digits = number.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return digits.slice(1);
  }
  return digits;
}

/** '9997777777' -> '+7 999 777-77-77'. Возвращает исходную строку, если цифр не 10. */
export function formatPhoneDigits(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (clean.length !== 10) return digits;
  return `+7 ${clean.slice(0, 3)} ${clean.slice(3, 6)}-${clean.slice(6, 8)}-${clean.slice(8, 10)}`;
}

/** Русская плюрализация: pluralizeRu(2, ['номер', 'номера', 'номеров']) -> 'номера'. */
export function pluralizeRu(
  count: number,
  forms: readonly [one: string, few: string, many: string],
): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

/** Уникальный id для заказов и новых сущностей админки. */
export function createId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

/** Текущая ISO-дата. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Название категории для бейджей: «серебро» → «Серебро». */
export function categoryLabel(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') return 'Без категории';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

