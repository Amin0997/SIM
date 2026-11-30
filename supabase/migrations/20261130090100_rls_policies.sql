-- ============================================================================
-- MegaTon — 02. RLS (Row Level Security) и привилегии ролей
-- ----------------------------------------------------------------------------
-- Модель доступа:
--   * anon (витрина, без логина):
--       - читает numbers/tariffs/tariff_packages, но только active-строки;
--       - может вызвать RPC create_order() — оформить заказ;
--       - НЕ читает orders/order_items/admin_users.
--   * authenticated (вошёл админ):
--       - видит всё (active и снятое с продажи), пишет каталоги;
--       - читает заказы и завершает их через RPC complete_order();
--       - читает admin_users.
--   * service_role: служебный ключ Supabase, обходит RLS (никогда не попадает
--     в браузер).
--
-- Ключевые правила:
--   - INSERT в orders/order_items НЕ разрешён напрямую никому (нет политик):
--     заказ создаётся только SECURITY DEFINER функцией create_order();
--   - UPDATE orders тоже только через RPC complete_order();
--   - is_admin() — SECURITY DEFINER, поэтому политики могут читать admin_users
--     от имени владельца функции.
--
-- Идемпотентность: DROP POLICY IF EXISTS + CREATE POLICY; GRANT/REVOKE можно
-- выполнять повторно.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. GRANT/REVOKE на уровне таблиц
-- RLS — основная граница, но привилегии тоже минимизируем: anon не получает
-- прав на запись в каталоги и вообще не получает прав на заказы/админов.
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- admin_users: только админ (через RLS).
revoke all on public.admin_users from anon, authenticated;
grant select, insert, update, delete on public.admin_users to authenticated;
grant all on public.admin_users to service_role;

-- Публичные каталоги: anon — только чтение, authenticated — чтение + запись.
revoke all on public.numbers, public.tariffs, public.tariff_packages from anon, authenticated;
grant select on public.numbers, public.tariffs, public.tariff_packages to anon;
grant select, insert, update, delete on public.numbers, public.tariffs, public.tariff_packages to authenticated;
grant all on public.numbers, public.tariffs, public.tariff_packages to service_role;

-- Заказы: прямое чтение/удаление — только админ; прямой INSERT/UPDATE закрыт
-- (нет GRANT + нет политики). Запись идёт через SECURITY DEFINER RPC.
revoke all on public.orders, public.order_items from anon, authenticated;
grant select, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant all on public.orders, public.order_items to service_role;

-- Идентификаторы order_items (identity) — служебные; выданы для service_role.
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 1. Включаем RLS
-- ----------------------------------------------------------------------------
alter table public.admin_users     enable row level security;
alter table public.numbers         enable row level security;
alter table public.tariffs         enable row level security;
alter table public.tariff_packages enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- ----------------------------------------------------------------------------
-- 2. admin_users — видит и меняет только админ
-- ----------------------------------------------------------------------------
drop policy if exists admin_users_admin_select on public.admin_users;
create policy admin_users_admin_select
  on public.admin_users
  for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists admin_users_admin_insert on public.admin_users;
create policy admin_users_admin_insert
  on public.admin_users
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists admin_users_admin_update on public.admin_users;
create policy admin_users_admin_update
  on public.admin_users
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists admin_users_admin_delete on public.admin_users;
create policy admin_users_admin_delete
  on public.admin_users
  for delete
  to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------------------
-- 3. numbers — публичное чтение active, запись только админ
-- ----------------------------------------------------------------------------
drop policy if exists numbers_public_select on public.numbers;
create policy numbers_public_select
  on public.numbers
  for select
  to anon, authenticated
  using (active or (select public.is_admin()));

drop policy if exists numbers_admin_insert on public.numbers;
create policy numbers_admin_insert
  on public.numbers
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists numbers_admin_update on public.numbers;
create policy numbers_admin_update
  on public.numbers
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists numbers_admin_delete on public.numbers;
create policy numbers_admin_delete
  on public.numbers
  for delete
  to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------------------
-- 4. tariffs — публичное чтение active, запись только админ
-- ----------------------------------------------------------------------------
drop policy if exists tariffs_public_select on public.tariffs;
create policy tariffs_public_select
  on public.tariffs
  for select
  to anon, authenticated
  using (active or (select public.is_admin()));

drop policy if exists tariffs_admin_insert on public.tariffs;
create policy tariffs_admin_insert
  on public.tariffs
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists tariffs_admin_update on public.tariffs;
create policy tariffs_admin_update
  on public.tariffs
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists tariffs_admin_delete on public.tariffs;
create policy tariffs_admin_delete
  on public.tariffs
  for delete
  to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------------------
-- 5. tariff_packages — публично видны пакеты только активных тарифов
-- ----------------------------------------------------------------------------
drop policy if exists tariff_packages_public_select on public.tariff_packages;
create policy tariff_packages_public_select
  on public.tariff_packages
  for select
  to anon, authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1
        from public.tariffs t
       where t.id = tariff_id
         and t.active
    )
  );

drop policy if exists tariff_packages_admin_insert on public.tariff_packages;
create policy tariff_packages_admin_insert
  on public.tariff_packages
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists tariff_packages_admin_update on public.tariff_packages;
create policy tariff_packages_admin_update
  on public.tariff_packages
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists tariff_packages_admin_delete on public.tariff_packages;
create policy tariff_packages_admin_delete
  on public.tariff_packages
  for delete
  to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------------------
-- 6. orders — чтение/удаление только админ.
-- ПОЛИТИК INSERT/UPDATE НЕТ НАМЕРЕННО: прямой INSERT/UPDATE запрещён даже
-- админу. Создание — RPC create_order(), завершение — RPC complete_order()
-- (обе SECURITY DEFINER и пишут от имени владельца схемы).
-- ----------------------------------------------------------------------------
drop policy if exists orders_admin_select on public.orders;
create policy orders_admin_select
  on public.orders
  for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists orders_admin_delete on public.orders;
create policy orders_admin_delete
  on public.orders
  for delete
  to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------------------
-- 7. order_items — чтение только админ; позиции создаёт/удаляет только RPC
-- (удаление позиций происходит каскадом при удалении заказа).
-- ----------------------------------------------------------------------------
drop policy if exists order_items_admin_select on public.order_items;
create policy order_items_admin_select
  on public.order_items
  for select
  to authenticated
  using ((select public.is_admin()));
