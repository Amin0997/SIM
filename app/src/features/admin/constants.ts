import {
  History,
  LayoutDashboard,
  Settings,
  ShoppingBag,
  Smartphone,
  Store,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { OrderStatus, NumberCategory, PreferredContact } from '@/types';

export interface AdminNavItem {
  /** Абсолютный путь раздела. */
  to: string;
  label: string;
  icon: LucideIcon;
  /** Для NavLink: точное совпадение (нужно только для «Обзора»). */
  end?: boolean;
}

/** Навигация админки: сайдбар на desktop, нижние табы на mobile. */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { to: '/admin', label: 'Обзор', icon: LayoutDashboard, end: true },
  { to: '/admin/storefront', label: 'Витрина', icon: Store },
  { to: '/admin/numbers', label: 'Номера', icon: Smartphone },
  { to: '/admin/tariffs', label: 'Тарифы', icon: Zap },
  { to: '/admin/orders', label: 'Заказы', icon: ShoppingBag },
  { to: '/admin/history', label: 'История', icon: History },
  { to: '/admin/settings', label: 'Настройки', icon: Settings },
];

/** Подписи статусов заказа (бейджи в админке). */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Новый',
  completed: 'Завершён',
};

/** Подписи предпочитаемого способа связи покупателя. */
export const PREFERRED_CONTACT_LABELS: Record<PreferredContact, string> = {
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  max: 'Max',
  call: 'Звонок',
};

export const CATEGORY_OPTIONS: readonly NumberCategory[] = ['красивые', 'зеркальные', 'простые'];

/**
 * Сортировки списков в админке. Формат получения больше не фильтр: любой
 * номер/тариф доступен и как eSIM, и в салоне.
 */
export type AdminSort = 'newest' | 'price-asc' | 'price-desc' | 'discount';

export const NUMBER_SORT_OPTIONS: readonly { value: AdminSort; label: string }[] = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'price-asc', label: 'По цене ↑' },
  { value: 'price-desc', label: 'По цене ↓' },
  { value: 'discount', label: 'По размеру скидки' },
] as const;

export const TARIFF_SORT_OPTIONS: readonly { value: AdminSort; label: string }[] = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'price-asc', label: 'По цене ↑' },
  { value: 'price-desc', label: 'По цене ↓' },
] as const;

/** Сколько последних заказов показываем на «Обзоре». */
export const DASHBOARD_RECENT_ORDERS = 5;
