/**
 * RTK Query: единственный источник каталожных данных, заказов и сессии админа.
 *
 * Транспорт вынесен в `src/api/dataSource/` — там две реализации одного
 * интерфейса (REST `../server` для локальной разработки и Supabase для прода).
 * Сам apiSlice от режима не зависит: endpoints вызывают методы `dataSource` через
 * `queryFn`, кэш/теги/хуки остались прежними, поэтому UI, корзина, оформление,
 * админка и e2e не меняются.
 *
 * Ошибки слоя данных (`ApiError`) превращаются в `FetchBaseQueryError` с той же
 * формой, что раньше отдавал fetchBaseQuery (`{ status, data: { error } }` или
 * `CUSTOM_ERROR` для сети), — все экраны ошибок и middleware сессии работают как
 * прежде.
 */

import { createApi } from '@reduxjs/toolkit/query/react';
import { fakeBaseQuery, type QueryReturnValue } from '@reduxjs/toolkit/query';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { isApiError } from '@/api/client';
import { dataSource } from '@/api/dataSource';
import type { ApiErrorBody } from '@/api/types';
import type {
  ApiCategory,
  ApiNumber,
  ApiOrder,
  ApiStorefrontCard,
  ApiTariff,
  CategoryInput,
  ChangePasswordRequest,
  ChangePasswordResponse,
  CreateOrderRequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MutationOk,
  NumberInput,
  NumberPatch,
  OrdersQuery,
  StorefrontCardInput,
  TariffInput,
  TariffPatch,
} from '@/api/types';

export type { FetchBaseQueryError };

/** Параметры GET /api/numbers (и таблицы numbers в Supabase). */
export interface NumbersQuery {
  /** true — только активные (витрина), false — только скрытые, не задано — все (админка). */
  active?: boolean;
}

/** Параметры GET /api/tariffs. */
export interface TariffsQuery {
  active?: boolean;
}

/**
 * Ошибка слоя данных → формат ошибки RTK Query.
 *
 * Числовой `status` (400/401/403/404/409/5xx) несут `data.error` с `message` и
 * `details`, поэтому `queryErrorMessage`/`queryFieldError` разбирают его как
 * раньше. Сетевой сбой (`ApiError.status === 0`) отдаём как `CUSTOM_ERROR` с
 * понятным текстом — на нём построены подсказка «Запустите API» и error state.
 */
function toFetchBaseQueryError(error: unknown): FetchBaseQueryError {
  if (isApiError(error)) {
    if (error.status === 0) return { status: 'CUSTOM_ERROR', error: error.message };
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    };
    return { status: error.status, data: body };
  }
  const message = error instanceof Error ? error.message : '';
  return {
    status: 'CUSTOM_ERROR',
    error: message.trim() !== '' ? message : 'Не удалось выполнить запрос',
  };
}

/**
 * Результат queryFn для API с `fakeBaseQuery`: meta-тип у него `{}`.
 */
type QueryFnResult<T> = QueryReturnValue<T, FetchBaseQueryError, {} | undefined>;

/**
 * Выполняет запрос к источнику данных и нормализует ошибку для RTK Query.
 * Отмену (AbortError) пробрасываем как есть — так же вёл себя fetchBaseQuery.
 */
async function runQuery<T>(
  request: () => Promise<T>,
  signal?: AbortSignal,
): Promise<QueryFnResult<T>> {
  try {
    return { data: await request() };
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    return { error: toFetchBaseQueryError(error) };
  }
}

export const apiSlice = createApi({
  reducerPath: 'api',
  // Всё ходит через dataSource (queryFn), поэтому baseQuery не используется.
  baseQuery: fakeBaseQuery<FetchBaseQueryError>(),
  tagTypes: [
    'Number',
    'NumberList',
    'Tariff',
    'TariffList',
    'Order',
    'OrderList',
    'StorefrontCardList',
    'CategoryList',
    'Session',
  ],
  endpoints: (builder) => ({
    /* ------------------------------ номера ------------------------------ */
    getNumbers: builder.query<ApiNumber[], NumbersQuery | void>({
      queryFn: (params, { signal }) =>
        runQuery(() => dataSource.listNumbers({ active: params?.active }), signal),
      providesTags: (result) => [
        { type: 'NumberList', id: 'LIST' },
        ...(result ?? []).map((item) => ({ type: 'Number' as const, id: item.id })),
      ],
    }),
    getNumber: builder.query<ApiNumber, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.getNumber(id), signal),
      providesTags: (_result, _error, id) => [{ type: 'Number', id }],
    }),
    createNumber: builder.mutation<ApiNumber, NumberInput>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.createNumber(body), signal),
      invalidatesTags: [{ type: 'NumberList', id: 'LIST' }],
    }),
    updateNumber: builder.mutation<ApiNumber, { id: string; changes: NumberPatch }>({
      queryFn: ({ id, changes }, { signal }) =>
        runQuery(() => dataSource.updateNumber(id, changes), signal),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Number', id },
        { type: 'NumberList', id: 'LIST' },
      ],
    }),
    deleteNumber: builder.mutation<MutationOk, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.deleteNumber(id), signal),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Number', id },
        { type: 'NumberList', id: 'LIST' },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* ------------------------------ тарифы ------------------------------ */
    getTariffs: builder.query<ApiTariff[], TariffsQuery | void>({
      queryFn: (params, { signal }) =>
        runQuery(() => dataSource.listTariffs({ active: params?.active }), signal),
      providesTags: (result) => [
        { type: 'TariffList', id: 'LIST' },
        ...(result ?? []).map((item) => ({ type: 'Tariff' as const, id: item.id })),
      ],
    }),
    getTariff: builder.query<ApiTariff, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.getTariff(id), signal),
      providesTags: (_result, _error, id) => [{ type: 'Tariff', id }],
    }),
    createTariff: builder.mutation<ApiTariff, TariffInput>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.createTariff(body), signal),
      invalidatesTags: [{ type: 'TariffList', id: 'LIST' }],
    }),
    updateTariff: builder.mutation<ApiTariff, { id: string; changes: TariffPatch }>({
      queryFn: ({ id, changes }, { signal }) =>
        runQuery(() => dataSource.updateTariff(id, changes), signal),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Tariff', id },
        { type: 'TariffList', id: 'LIST' },
      ],
    }),
    deleteTariff: builder.mutation<MutationOk, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.deleteTariff(id), signal),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Tariff', id },
        { type: 'TariffList', id: 'LIST' },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* --------------------------- витрина (герой) -------------------------- */
    /** Карточки-плашки на главной: читают и карусель, и админка. */
    getStorefrontCards: builder.query<ApiStorefrontCard[], void>({
      queryFn: (_arg, { signal }) => runQuery(() => dataSource.listStorefrontCards(), signal),
      providesTags: [{ type: 'StorefrontCardList', id: 'LIST' }],
    }),
    createStorefrontCard: builder.mutation<ApiStorefrontCard, StorefrontCardInput>({
      queryFn: (body, { signal }) =>
        runQuery(() => dataSource.createStorefrontCard(body), signal),
      invalidatesTags: [{ type: 'StorefrontCardList', id: 'LIST' }],
    }),
    /** Полная замена карточки — доступна только с сессией админа. */
    updateStorefrontCard: builder.mutation<
      ApiStorefrontCard,
      { id: string; input: StorefrontCardInput }
    >({
      queryFn: ({ id, input }, { signal }) =>
        runQuery(() => dataSource.updateStorefrontCard(id, input), signal),
      invalidatesTags: [{ type: 'StorefrontCardList', id: 'LIST' }],
    }),
    deleteStorefrontCard: builder.mutation<MutationOk, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.deleteStorefrontCard(id), signal),
      invalidatesTags: (_result, _error, id) => [
        { type: 'StorefrontCardList', id: 'LIST' },
        { type: 'StorefrontCardList', id },
      ],
    }),

    /* ------------------------------ категории ----------------------------- */
    getCategories: builder.query<ApiCategory[], void>({
      queryFn: (_arg, { signal }) => runQuery(() => dataSource.listCategories(), signal),
      providesTags: [{ type: 'CategoryList', id: 'LIST' }],
    }),
    createCategory: builder.mutation<ApiCategory, CategoryInput>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.createCategory(body), signal),
      invalidatesTags: [{ type: 'CategoryList', id: 'LIST' }],
    }),
    deleteCategory: builder.mutation<MutationOk, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.deleteCategory(id), signal),
      invalidatesTags: [{ type: 'CategoryList', id: 'LIST' }],
    }),

    /* ------------------------------ заказы ------------------------------ */
    /**
     * Список заказов админки. `status` фильтрует новые/завершённые:
     *  - `{ status: 'new' }` — страница «Заказы»;
     *  - `{ status: 'completed' }` — «История»;
     *  - без параметра / `all` — все (счётчики «Обзора»).
     */
    getOrders: builder.query<ApiOrder[], OrdersQuery | void>({
      queryFn: (params, { signal }) =>
        runQuery(() => dataSource.listOrders(params ?? undefined), signal),
      providesTags: (result) => [
        { type: 'OrderList', id: 'LIST' },
        ...(result ?? []).map((order) => ({ type: 'Order' as const, id: order.id })),
      ],
    }),
    /** Публичный: бэкенд считает цены и возвращает готовый заказ. */
    createOrder: builder.mutation<ApiOrder, CreateOrderRequest>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.createOrder(body), signal),
      invalidatesTags: [
        { type: 'OrderList', id: 'LIST' },
        { type: 'NumberList', id: 'LIST' },
      ],
    }),
    /**
     * Завершение заказа: `new` -> `completed` на бэкенде. После инвалидации
     * заказ исчезает из «Заказов» и появляется в «Истории».
     */
    completeOrder: builder.mutation<ApiOrder, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.completeOrder(id), signal),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),
    deleteOrder: builder.mutation<MutationOk, string>({
      queryFn: (id, { signal }) => runQuery(() => dataSource.deleteOrder(id), signal),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* ------------------------------ сессия ------------------------------ */
    login: builder.mutation<LoginResponse, LoginRequest>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.login(body), signal),
      invalidatesTags: (_result, error) =>
        // В Supabase-режиме после входа anon-кэш каталога (только active-строки)
        // устаревает: админу нужны все строки, включая скрытые. В REST-режиме
        // ответ и раньше не зависел от авторизации — лишний refetch не нужен.
        dataSource.mode === 'supabase' && !error
          ? [
              'Session',
              { type: 'NumberList', id: 'LIST' },
              { type: 'TariffList', id: 'LIST' },
              { type: 'OrderList', id: 'LIST' },
            ]
          : ['Session'],
    }),
    /** Токен/сессию на бэкенде не отзывают вручную: клиент стирает их сам. */
    logout: builder.mutation<MutationOk, void>({
      queryFn: (_arg, { signal }) => runQuery(() => dataSource.logout(), signal),
      invalidatesTags: ['Session'],
    }),
    getMe: builder.query<MeResponse, void>({
      queryFn: (_arg, { signal }) => runQuery(() => dataSource.me(), signal),
      providesTags: ['Session'],
    }),
    changePassword: builder.mutation<ChangePasswordResponse, ChangePasswordRequest>({
      queryFn: (body, { signal }) => runQuery(() => dataSource.changePassword(body), signal),
      invalidatesTags: ['Session'],
    }),
    getHealth: builder.query<{ status: string; [key: string]: unknown }, void>({
      queryFn: (_arg, { signal }) => runQuery(() => dataSource.health(), signal),
    }),
  }),
});

export const {
  useGetNumbersQuery,
  useGetNumberQuery,
  useCreateNumberMutation,
  useUpdateNumberMutation,
  useDeleteNumberMutation,
  useGetTariffsQuery,
  useGetTariffQuery,
  useCreateTariffMutation,
  useUpdateTariffMutation,
  useDeleteTariffMutation,
  useGetStorefrontCardsQuery,
  useCreateStorefrontCardMutation,
  useUpdateStorefrontCardMutation,
  useDeleteStorefrontCardMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetOrdersQuery,
  useCreateOrderMutation,
  useCompleteOrderMutation,
  useDeleteOrderMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useChangePasswordMutation,
  useGetHealthQuery,
} = apiSlice;
