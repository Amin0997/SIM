/**
 * Хуки чтения каталога и заказов из API.
 *
 * Каждый хук держит подписку на кэш RTK Query и, если данных ещё нет, досылает
 * запрос — поэтому любой экран (витрина, корзина, админка) получает свежие
 * данные сервера, а не копию в сторе. Одинаковые запросы дедуплицируются:
 * загрузка идёт один раз на всех подписчиков.
 */

import { useMemo } from 'react';
import {
  useGetCategoriesQuery,
  useGetNumbersQuery,
  useGetOrdersQuery,
  useGetStorefrontCardsQuery,
  useGetTariffsQuery,
} from '@/api/apiSlice';
import { queryErrorMessage } from '@/api/errors';
import type {
  ApiCategory,
  ApiNumber,
  ApiOrder,
  ApiStorefrontCard,
  ApiTariff,
} from '@/api/types';
import { useAppSelector } from '@/app/hooks';
import { selectCartItems } from '@/features/cart/cartSlice';
import {
  buildCartLines,
  cartLinesCount,
  cartLinesTotal,
  type CartLine,
} from '@/features/cart/cartSelectors';

/** Состояние запроса в терминах, удобных для UI. */
export interface QueryStatus {
  isLoading: boolean;
  /** Фоновый перезапрос идёт (данные уже есть). */
  isFetching: boolean;
  isError: boolean;
  errorMessage: string | null;
  /** Повторить запрос (кнопка «Повторить» в error state). */
  refetch: () => void;
}

interface CatalogQuery<T> {
  items: T[];
}

/** Все номера каталога, включая скрытые (админка). */
export function useAllNumbers(): CatalogQuery<ApiNumber> & QueryStatus {
  const query = useGetNumbersQuery();
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить номера')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Активные номера для витрины. */
export function useActiveNumbers(): CatalogQuery<ApiNumber> & QueryStatus {
  const query = useGetNumbersQuery({ active: true });
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить номера')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Все тарифы (админка). */
export function useAllTariffs(): CatalogQuery<ApiTariff> & QueryStatus {
  const query = useGetTariffsQuery();
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить тарифы')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Активные тарифы для витрины. */
export function useActiveTariffs(): CatalogQuery<ApiTariff> & QueryStatus {
  const query = useGetTariffsQuery({ active: true });
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить тарифы')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Заказы — только для авторизованной админки (`enabled`). */
export function useOrders(
  enabled = true,
  status?: 'new' | 'completed' | 'all',
): CatalogQuery<ApiOrder> & QueryStatus {
  const query = useGetOrdersQuery(status ? { status } : undefined, { skip: !enabled });
  return {
    items: query.data ?? [],
    isLoading: enabled && query.isLoading,
    isFetching: query.isFetching,
    isError: enabled && query.isError,
    errorMessage:
      enabled && query.isError ? queryErrorMessage(query.error, 'Не удалось загрузить заказы') : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Справочник категорий: нужен витрине (фильтры) и формам админки. */
export function useCategories(): CatalogQuery<ApiCategory> & QueryStatus {
  const query = useGetCategoriesQuery();
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить категории')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Карточки-витрины на главной (карусель и админка). */
export function useStorefrontCards(): CatalogQuery<ApiStorefrontCard> & QueryStatus {
  const query = useGetStorefrontCardsQuery();
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.isError
      ? queryErrorMessage(query.error, 'Не удалось загрузить карточки витрины')
      : null,
    refetch: () => {
      void query.refetch();
    },
  };
}

/* --------------------------------- корзина -------------------------------- */

export interface CartQueryResult {
  lines: CartLine[];
  count: number;
  total: number;
  isLoading: boolean;
}

/**
 * Строки корзины, «разрешённые» в товары каталога из API.
 *
 * Подписка на обе коллекции (номера + тарифы) живёт здесь, поэтому корзина,
 * шапка и оформление получают названия и цены сразу после загрузки каталога —
 * без зависимости от того, какой экран открылся первым.
 */
export function useCartLines(): CartQueryResult {
  const items = useAppSelector(selectCartItems);
  const numbersQuery = useGetNumbersQuery();
  const tariffsQuery = useGetTariffsQuery();

  const numbers = useMemo(() => numbersQuery.data ?? [], [numbersQuery.data]);
  const tariffs = useMemo(() => tariffsQuery.data ?? [], [tariffsQuery.data]);

  return useMemo(() => {
    const lines = buildCartLines(items, numbers, tariffs);
    return {
      lines,
      count: cartLinesCount(lines),
      total: cartLinesTotal(lines),
      isLoading: numbersQuery.isLoading || tariffsQuery.isLoading,
    };
  }, [items, numbers, tariffs, numbersQuery.isLoading, tariffsQuery.isLoading]);
}
