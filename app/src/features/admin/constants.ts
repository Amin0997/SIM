import {
  LayoutDashboard,
  Settings,
  ShoppingBag,
  Smartphone,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { NumberCategory, SimFormat } from '@/types';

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
  { to: '/admin/numbers', label: 'Номера', icon: Smartphone },
  { to: '/admin/tariffs', label: 'Тарифы', icon: Zap },
  { to: '/admin/orders', label: 'Заказы', icon: ShoppingBag },
  { to: '/admin/settings', label: 'Настройки', icon: Settings },
];

export const CATEGORY_OPTIONS: readonly NumberCategory[] = ['красивые', 'зеркальные', 'простые'];

export const FORMAT_OPTIONS: readonly SimFormat[] = ['eSIM', 'салон'];

/** Сколько последних заказов показываем на «Обзоре». */
export const DASHBOARD_RECENT_ORDERS = 5;
