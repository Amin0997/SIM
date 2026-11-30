/**
 * RTK Query: единственный источник каталожных данных, заказов и сессии админа.
 *
 * Номера/тарифы и заказы живут на сервере (JSON-хранилище), поэтому клиент
 * только читает и мутирует через API, а инвалидация тегов обновляет кэш.
 * Никакого localStorage-персиста домена: корзина и UI остаются в RTK-слайсах.
 *
 * Если сервер не отвечает, запрос возвращает ошибку со `status: 'CUSTOM_ERROR'`
 * и понятным текстом — экраны показывают error state и кнопку «Повторить».
 */

import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { API_BASE, NETWORK_ERROR_MESSAGE, readToken } from '@/api/client';
import type {
  ApiNumber,
  ApiOrder,
  ApiTariff,
  ChangePasswordRequest,
  ChangePasswordResponse,
  CreateOrderRequest,
  ListResponse,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MutationOk,
  NumberInput,
  NumberPatch,
  OrdersQuery,
  TariffInput,
  TariffPatch,
} from '@/api/types';

export type { FetchBaseQueryError };

const NETWORK_ERROR: FetchBaseQueryError = {
  status: 'CUSTOM_ERROR',
  error: NETWORK_ERROR_MESSAGE,
};

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE,
  prepareHeaders: (headers) => {
    const token = readToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

/**
 * Обёртка: сетевой сбой fetchBaseQuery («fetch() отклонился», таймаут, ответ без
 * статуса) превращаем в одну понятную ошибку «сервер недоступен».
 */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  try {
    const result = await rawBaseQuery(args, api, extraOptions);
    const error = result.error;
    if (error) {
      if (error.status === 'FETCH_ERROR') return { error: NETWORK_ERROR };
      if (error.status === 'TIMEOUT_ERROR') return { error: NETWORK_ERROR };
      // originalStatus 0 — запрос не дошёл до нашего API (Vite-прокси не смог
      // открыть соединение к серверу), а не реальная ошибка разбора JSON.
      if (error.status === 'PARSING_ERROR' && error.originalStatus === 0) {
        return { error: NETWORK_ERROR };
      }
    }
    return result;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    return { error: NETWORK_ERROR };
  }
};

/** Параметры GET /api/numbers. */
export interface NumbersQuery {
  /** true — только активные (витрина), false — только скрытые, не задано — все (админка). */
  active?: boolean;
}

/** Параметры GET /api/tariffs. */
export interface TariffsQuery {
  active?: boolean;
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Number', 'NumberList', 'Tariff', 'TariffList', 'Order', 'OrderList', 'Session'],
  endpoints: (builder) => ({
    /* ------------------------------ номера ------------------------------ */
    getNumbers: builder.query<ApiNumber[], NumbersQuery | void>({
      query: (params) => ({
        url: '/numbers',
        ...(params?.active === undefined
          ? {}
          : { params: { active: params.active ? 'true' : 'false' } }),
      }),
      transformResponse: (response: ListResponse<ApiNumber>) => response.items,
      providesTags: (result) => [
        { type: 'NumberList', id: 'LIST' },
        ...(result ?? []).map((item) => ({ type: 'Number' as const, id: item.id })),
      ],
    }),
    getNumber: builder.query<ApiNumber, string>({
      query: (id) => `/numbers/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Number', id }],
    }),
    createNumber: builder.mutation<ApiNumber, NumberInput>({
      query: (body) => ({ url: '/numbers', method: 'POST', body }),
      invalidatesTags: [{ type: 'NumberList', id: 'LIST' }],
    }),
    updateNumber: builder.mutation<ApiNumber, { id: string; changes: NumberPatch }>({
      query: ({ id, changes }) => ({
        url: `/numbers/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: changes,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Number', id },
        { type: 'NumberList', id: 'LIST' },
      ],
    }),
    deleteNumber: builder.mutation<MutationOk, string>({
      query: (id) => ({ url: `/numbers/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Number', id },
        { type: 'NumberList', id: 'LIST' },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* ------------------------------ тарифы ------------------------------ */
    getTariffs: builder.query<ApiTariff[], TariffsQuery | void>({
      query: (params) => ({
        url: '/tariffs',
        ...(params?.active === undefined
          ? {}
          : { params: { active: params.active ? 'true' : 'false' } }),
      }),
      transformResponse: (response: ListResponse<ApiTariff>) => response.items,
      providesTags: (result) => [
        { type: 'TariffList', id: 'LIST' },
        ...(result ?? []).map((item) => ({ type: 'Tariff' as const, id: item.id })),
      ],
    }),
    getTariff: builder.query<ApiTariff, string>({
      query: (id) => `/tariffs/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Tariff', id }],
    }),
    createTariff: builder.mutation<ApiTariff, TariffInput>({
      query: (body) => ({ url: '/tariffs', method: 'POST', body }),
      invalidatesTags: [{ type: 'TariffList', id: 'LIST' }],
    }),
    updateTariff: builder.mutation<ApiTariff, { id: string; changes: TariffPatch }>({
      query: ({ id, changes }) => ({
        url: `/tariffs/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: changes,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Tariff', id },
        { type: 'TariffList', id: 'LIST' },
      ],
    }),
    deleteTariff: builder.mutation<MutationOk, string>({
      query: (id) => ({ url: `/tariffs/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Tariff', id },
        { type: 'TariffList', id: 'LIST' },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* ------------------------------ заказы ------------------------------ */
    /**
     * Список заказов админки. `status` фильтрует новые/завершённые:
     *  - `{ status: 'new' }` — страница «Заказы»;
     *  - `{ status: 'completed' }` — «История»;
     *  - без параметра / `all` — все (счётчики «Обзора»).
     */
    getOrders: builder.query<ApiOrder[], OrdersQuery | void>({
      query: (params) => ({
        url: '/orders',
        ...(params?.status === undefined || params.status === 'all'
          ? {}
          : { params: { status: params.status } }),
      }),
      transformResponse: (response: ListResponse<ApiOrder>) => response.items,
      providesTags: (result) => [
        { type: 'OrderList', id: 'LIST' },
        ...(result ?? []).map((order) => ({ type: 'Order' as const, id: order.id })),
      ],
    }),
    /** Публичный: сервер считает цены и возвращает готовый заказ. */
    createOrder: builder.mutation<ApiOrder, CreateOrderRequest>({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: [
        { type: 'OrderList', id: 'LIST' },
        { type: 'NumberList', id: 'LIST' },
      ],
    }),
    /**
     * Завершение заказа: `new` -> `completed` на сервере. После инвалидации
     * заказ исчезает из «Заказов» и появляется в «Истории».
     */
    completeOrder: builder.mutation<ApiOrder, string>({
      query: (id) => ({ url: `/orders/${encodeURIComponent(id)}/complete`, method: 'PATCH' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),
    deleteOrder: builder.mutation<MutationOk, string>({
      query: (id) => ({ url: `/orders/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        { type: 'OrderList', id: 'LIST' },
      ],
    }),

    /* ------------------------------ сессия ------------------------------ */
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      invalidatesTags: ['Session'],
    }),
    /** JWT/подписанный токен на сервере не отзывается вручную: клиент стирает его сам. */
    logout: builder.mutation<MutationOk, void>({
      query: () => ({ url: '/auth/logout', method: 'POST', body: {} }),
      invalidatesTags: ['Session'],
    }),
    getMe: builder.query<MeResponse, void>({
      query: () => '/auth/me',
      providesTags: ['Session'],
    }),
    changePassword: builder.mutation<ChangePasswordResponse, ChangePasswordRequest>({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      invalidatesTags: ['Session'],
    }),
    getHealth: builder.query<{ status: string; [key: string]: unknown }, void>({
      query: () => '/health',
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
