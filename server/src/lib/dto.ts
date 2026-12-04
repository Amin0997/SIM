import type { Order, PhoneNumber, Tariff } from '../types.js';
import { finalNumberPrice } from './pricing.js';

/**
 * DTO для API. Сериализация идёт через явный whitelist полей, поэтому в
 * ответах физически не может появиться `format`/`formats`, даже если такие
 * ключи каким-то образом окажутся в старом db.json.
 */

export interface PublicNumber extends PhoneNumber {
  /** Итоговая цена (manualPrice ?? basePrice с учётом скидки), ₽. Только для чтения. */
  finalPrice: number;
}

export function toPublicNumber(number: PhoneNumber): PublicNumber {
  return {
    id: number.id,
    number: number.number,
    digits: number.digits,
    suffix: number.suffix,
    basePrice: number.basePrice,
    discountPercent: number.discountPercent,
    manualPrice: number.manualPrice,
    category: number.category,
    tags: [...number.tags],
    ...(number.description !== undefined ? { description: number.description } : {}),
    // У записей из очень старых db.json поля могло не быть — отдаём строго boolean.
    popular: number.popular === true,
    active: number.active,
    createdAt: number.createdAt,
    finalPrice: finalNumberPrice(number),
  };
}

export function toPublicTariff(tariff: Tariff): Tariff {
  return {
    id: tariff.id,
    name: tariff.name,
    price: tariff.price,
    oldPrice: tariff.oldPrice,
    description: tariff.description,
    packages: tariff.packages.map((pkg) => ({
      id: pkg.id,
      title: pkg.title,
      internetGb: pkg.internetGb,
      minutes: pkg.minutes,
      sms: pkg.sms,
      socialUnlimited: pkg.socialUnlimited,
      ...(pkg.priceAddon !== undefined ? { priceAddon: pkg.priceAddon } : {}),
    })),
    categories: Array.isArray(tariff.categories) ? [...tariff.categories] : [],
    popular: tariff.popular,
    active: tariff.active,
    createdAt: tariff.createdAt,
  };
}

export function toPublicOrder(order: Order): Order {
  return {
    id: order.id,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      kind: item.kind,
      id: item.id,
      qty: item.qty,
      title: item.title,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
    total: order.total,
    customer: {
      name: order.customer.name,
      phone: order.customer.phone,
      email: order.customer.email,
      delivery: order.customer.delivery,
      city: order.customer.city,
      // Защита от старых записей, просочившихся мимо миграции.
      preferredContact: order.customer.preferredContact ?? 'call',
    },
    status: order.status === 'completed' ? 'completed' : 'new',
    completedAt: order.completedAt ?? null,
  };
}
