-- ============================================================================
-- MegaTon — read-only проверка состояния базы после деплоя.
-- ----------------------------------------------------------------------------
-- Запуск на удалённом проекте:
--   supabase db query --remote --read-only --file supabase/verify.sql
-- либо вставить содержимое в Dashboard → SQL Editor.
--
-- Скрипт НИЧЕГО не изменяет: только SELECT'ы. Ожидаемые значения указаны в
-- колонке expected (для наглядности).
-- ============================================================================

-- 1. Каталог пуст (наполняется из админки), карточки-витрины — 3 заглушки.
select 'numbers' as entity, count(*) as actual, 0 as expected from public.numbers
union all
select 'tariffs', count(*), 0 from public.tariffs
union all
select 'tariff_packages', count(*), 0 from public.tariff_packages
union all
select 'categories', count(*), 0 from public.categories
union all
select 'storefront_cards', count(*), 3 from public.storefront_card
order by entity;

-- 2. Карточки-витрины: порядок и поля СМС/безлимитов.
select id, sort_order, number, tariff_name, internet_gb, internet_unlimited,
       minutes, minutes_unlimited, sms, sms_unlimited, social_unlimited, active
  from public.storefront_card
 order by sort_order;

-- 3. FK «номер → категория» на месте, старого CHECK больше нет.
select 'numbers_category_fkey' as constraint_name,
       count(*) as actual, 1 as expected
  from pg_constraint
 where conrelid = 'public.numbers'::regclass
   and conname = 'numbers_category_fkey'
union all
select 'numbers_category_check', count(*), 0
  from pg_constraint
 where conrelid = 'public.numbers'::regclass
   and conname = 'numbers_category_check';

-- 4. RLS включён на всех таблицах public (8 строк, rls_enabled = true).
select c.relname as table_name, c.relrowsecurity as rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('admin_users', 'numbers', 'tariffs', 'tariff_packages', 'orders',
                     'order_items', 'storefront_card', 'categories')
 order by c.relname;

-- 5. Список политик RLS (27 политик: 4 admin_users + 4 numbers + 4 tariffs
--    + 4 tariff_packages + 2 orders + 1 order_items + 4 storefront_card
--    + 4 categories).
select tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public'
 order by tablename, policyname;

-- 6. Функции API на месте.
select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('is_admin', 'create_order', 'complete_order',
                     'generate_order_id', 'set_updated_at')
 order by p.proname;

-- 7. View для админки существует.
select table_name
  from information_schema.views
 where table_schema = 'public'
   and table_name = 'orders_with_items';

-- 8. Админ добавлен (ожидается 1 строка после шага README).
select id, email, created_at from public.admin_users order by created_at;
