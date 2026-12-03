/**
 * REST-реализация источника данных — текущий Express API `../server`
 * (`server/src/routes/*`). Один в один повторяет запросы, которые раньше делал
 * RTK Query через `fetchBaseQuery`: тот же транспорт `apiRequest`, те же пути,
 * тела и коды ответов — поэтому поведение локальной разработки и e2e не меняется.
 *
 * Все запросы идут на относительный `/api/...` (Vite-прокси в dev, один origin
 * в production). Ошибки приходят как `ApiError` (`client.ts`), их превращает в
 * `FetchBaseQueryError` адаптер в `apiSlice.ts`.
 */

import { apiRequest } from '@/api/client';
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
  ListResponse,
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
import type { CatalogFilter, DataSource, HealthResponse } from './types';

function activeQuery(active: boolean | undefined): Record<string, string> | undefined {
  return active === undefined ? undefined : { active: active ? 'true' : 'false' };
}

export const restDataSource: DataSource = {
  mode: 'rest',

  /* -------------------------------- номера -------------------------------- */
  async listNumbers(query?: CatalogFilter, options = {}): Promise<ApiNumber[]> {
    const response = await apiRequest<ListResponse<ApiNumber>>('/numbers', {
      query: activeQuery(query?.active),
      signal: options.signal,
    });
    return response.items;
  },

  getNumber(id, options = {}) {
    return apiRequest<ApiNumber>(`/numbers/${encodeURIComponent(id)}`, {
      signal: options.signal,
    });
  },

  createNumber(input: NumberInput, options = {}) {
    // Тело POST — доменный NumberInput как есть: сервер принимает `popular`
    // (необязателен, по умолчанию false) и возвращает его же в ответе.
    return apiRequest<ApiNumber>('/numbers', { method: 'POST', body: input, signal: options.signal });
  },

  updateNumber(id, changes: NumberPatch, options = {}) {
    // PATCH — только изменённые поля: `popular: boolean` переключает бейдж,
    // не передан — сервер оставляет прежнее значение.
    return apiRequest<ApiNumber>(`/numbers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: changes,
      signal: options.signal,
    });
  },

  deleteNumber(id, options = {}) {
    return apiRequest<MutationOk>(`/numbers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  /* -------------------------------- тарифы -------------------------------- */
  async listTariffs(query?: CatalogFilter, options = {}): Promise<ApiTariff[]> {
    const response = await apiRequest<ListResponse<ApiTariff>>('/tariffs', {
      query: activeQuery(query?.active),
      signal: options.signal,
    });
    return response.items;
  },

  getTariff(id, options = {}) {
    return apiRequest<ApiTariff>(`/tariffs/${encodeURIComponent(id)}`, {
      signal: options.signal,
    });
  },

  createTariff(input: TariffInput, options = {}) {
    return apiRequest<ApiTariff>('/tariffs', { method: 'POST', body: input, signal: options.signal });
  },

  updateTariff(id, changes: TariffPatch, options = {}) {
    return apiRequest<ApiTariff>(`/tariffs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: changes,
      signal: options.signal,
    });
  },

  deleteTariff(id, options = {}) {
    return apiRequest<MutationOk>(`/tariffs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  /* --------------------------- витрина (герой) ---------------------------- */
  async listStorefrontCards(options = {}) {
    const response = await apiRequest<ListResponse<ApiStorefrontCard>>('/storefront-cards', {
      signal: options.signal,
    });
    return response.items;
  },

  createStorefrontCard(input: StorefrontCardInput, options = {}) {
    return apiRequest<ApiStorefrontCard>('/storefront-cards', {
      method: 'POST',
      body: input,
      signal: options.signal,
    });
  },

  updateStorefrontCard(id: string, input: StorefrontCardInput, options = {}) {
    return apiRequest<ApiStorefrontCard>(`/storefront-cards/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
      signal: options.signal,
    });
  },

  deleteStorefrontCard(id: string, options = {}) {
    return apiRequest<MutationOk>(`/storefront-cards/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  /* ------------------------------- категории ------------------------------- */
  async listCategories(options = {}) {
    const response = await apiRequest<ListResponse<ApiCategory>>('/categories', {
      signal: options.signal,
    });
    return response.items;
  },

  createCategory(input: CategoryInput, options = {}) {
    return apiRequest<ApiCategory>('/categories', {
      method: 'POST',
      body: input,
      signal: options.signal,
    });
  },

  deleteCategory(id: string, options = {}) {
    return apiRequest<MutationOk>(`/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  /* -------------------------------- заказы -------------------------------- */
  async listOrders(query?: OrdersQuery, options = {}): Promise<ApiOrder[]> {
    const status = query?.status;
    const response = await apiRequest<ListResponse<ApiOrder>>('/orders', {
      query:
        status === undefined || status === 'all'
          ? undefined
          : {
              status,
              ...(query?.q ? { q: query.q } : {}),
              ...(query?.limit ? { limit: query.limit } : {}),
            },
      signal: options.signal,
    });
    return response.items;
  },

  createOrder(input: CreateOrderRequest, options = {}) {
    return apiRequest<ApiOrder>('/orders', { method: 'POST', body: input, signal: options.signal });
  },

  completeOrder(id, options = {}) {
    return apiRequest<ApiOrder>(`/orders/${encodeURIComponent(id)}/complete`, {
      method: 'PATCH',
      signal: options.signal,
    });
  },

  deleteOrder(id, options = {}) {
    return apiRequest<MutationOk>(`/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  /* -------------------------------- сессия -------------------------------- */
  login(input: LoginRequest, options = {}) {
    // Логин не считается «сессия истекла» при 401: это просто неверный пароль.
    return apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: input,
      onUnauthorized: false,
      signal: options.signal,
    });
  },

  logout(options = {}) {
    return apiRequest<MutationOk>('/auth/logout', {
      method: 'POST',
      body: {},
      signal: options.signal,
    });
  },

  me(options = {}) {
    return apiRequest<MeResponse>('/auth/me', { signal: options.signal });
  },

  changePassword(input: ChangePasswordRequest, options = {}) {
    return apiRequest<ChangePasswordResponse>('/auth/change-password', {
      method: 'POST',
      body: input,
      signal: options.signal,
    });
  },

  /* ------------------------------- служебное ------------------------------ */
  health(options = {}) {
    return apiRequest<HealthResponse>('/health', { signal: options.signal });
  },
};
