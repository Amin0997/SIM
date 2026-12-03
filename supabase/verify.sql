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

-- 1. Количество строк после seed: 24 номера, 12 тарифов, 16 пакетов.
select 'numbers' as entity, count(*) as actual, 24 as expected from public.numbers
union all
select 'tariffs', count(*), 12 from public.tariffs
union all
select 'tariff_packages', count(*), 16 from public.tariff_packages
order by entity;

-- 2. Итоговые цены считаются generated-колонкой final_price.
--    Ожидаемые значения для нескольких номеров из seed:
--      megafon-9999999: 17900 (без скидки)
--      megafon-3333333: 10707 (12900 - 17%)
--      megafon-9034217:   659 (890 - 26%)
--      megafon-7777777: 24900 (без скидки)
select id, number, base_price, discount_percent, manual_price, final_price,
       case id
         when 'megafon-9999999' then 17900
         when 'megafon-3333333' then 10707
         when 'megafon-9034217' then 659
         when 'megafon-7777777' then 24900
       end as expected
  from public.numbers
 where id in ('megafon-9999999', 'megafon-3333333', 'megafon-9034217', 'megafon-7777777')
 order by id;

-- 3. Дубли номеров (должно быть 0 строк): уникальность number/digits.
select number, count(*) as duplicates
  from public.numbers
 group by number
having count(*) > 1
union all
select digits, count(*)
  from public.numbers
 group by digits
having count(*) > 1;

-- 4. Все номера и тарифы из seed активны (ожидается 24 и 12).
select 'active_numbers' as metric, count(*) as value from public.numbers where active
union all
select 'active_tariffs', count(*) from public.tariffs where active;

-- 5. Пакеты сгруппированы по тарифам, порядок задан sort_order.
select t.id as tariff_id, t.name, count(p.id) as packages,
       string_agg(p.title, ', ' order by p.sort_order) as package_titles
  from public.tariffs t
  left join public.tariff_packages p on p.tariff_id = t.id
 group by t.id, t.name
 order by t.created_at;

-- 6. RLS включён на всех таблицах public (7 строк, rls_enabled = true).
select c.relname as table_name, c.relrowsecurity as rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('admin_users', 'numbers', 'tariffs', 'tariff_packages', 'orders',
                     'order_items', 'storefront_card')
 order by c.relname;

-- 7. Список политик RLS (22 политики: 4 admin_users + 4 numbers + 4 tariffs
--    + 4 tariff_packages + 2 orders + 1 order_items + 3 storefront_card).
select tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public'
 order by tablename, policyname;

-- 8. Функции API на месте.
select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('is_admin', 'create_order', 'complete_order',
                     'generate_order_id', 'set_updated_at')
 order by p.proname;

-- 9. View для админки существует.
select table_name
  from information_schema.views
 where table_schema = 'public'
   and table_name = 'orders_with_items';

-- 10. Админ добавлен (ожидается 1 строка после шага README).
select id, email, created_at from public.admin_users order by created_at;

-- 11. Признак «популярный номер недели» (миграция 20261201090000_number_popular.sql
--     + seed): колонка есть, популярных из seed — 4 (все активны).
select 'numbers.popular column' as metric,
       count(*) as actual,
       1 as expected
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'numbers'
   and column_name = 'popular'
union all
select 'popular_numbers', count(*), 4 from public.numbers where popular
union all
select 'popular_numbers_active', count(*), 4 from public.numbers where popular and active;

-- 11.1. Какие именно номера отмечены популярными (ожидается 4 строки).
select id, number, active, popular
  from public.numbers
 where popular
 order by id;

-- 12. Карточка-витрина на главной (миграция 20261202120000_storefront_card.sql):
--     одна строка id = 'main' с заглушкой из миграции.
select id, number, tariff_name, tariff_price, internet_gb, internet_unlimited,
       minutes, minutes_unlimited, social_unlimited, active, updated_at
  from public.storefront_card;
