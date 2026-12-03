-- ============================================================================
-- MegaTon — 07. Категории-справочник и несколько карточек витрины
-- ----------------------------------------------------------------------------
-- Что меняется:
--   1) public.categories — новый справочник категорий номеров (админка).
--      numbers.category теперь ссылается на categories.name (FK), а не на
--      жёсткий CHECK ('красивые','зеркальные','простые').
--   2) Каталог очищается: удаляются все номера и тарифы (требование заказчика).
--      Заказы-снимки не трогаем — они хранят копии названий/цен.
--   3) public.storefront_card становится коллекцией: несколько карточек для
--      карусели на главной (sort_order), плюс поля sms/sms_unlimited.
--
-- Идемпотентность: if not exists / drop if exists, повторный прогон безопасен.
-- ============================================================================

-- 1. Справочник категорий.
create table if not exists public.categories (
  id         text primary key,
  name       text not null unique,
  created_at timestamptz not null default now()
);

comment on table public.categories is
  'Справочник категорий номеров: управляется в админке, используется в фильтрах витрины.';
comment on column public.categories.name is
  'Название категории; на него ссылается numbers.category.';

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;

alter table public.categories enable row level security;

drop policy if exists categories_public_select on public.categories;
create policy categories_public_select
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists categories_admin_insert on public.categories;
create policy categories_admin_insert
  on public.categories
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists categories_admin_update on public.categories;
create policy categories_admin_update
  on public.categories
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists categories_admin_delete on public.categories;
create policy categories_admin_delete
  on public.categories
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 2. Убираем старый CHECK категории и подключаем FK на справочник.
alter table public.numbers drop constraint if exists numbers_category_check;

-- 3. Чистим каталог (номера и тарифы). Пакеты удалятся каскадом.
delete from public.numbers;
delete from public.tariffs;

-- FK добавляем после очистки: старые значения категорий больше не мешают.
alter table public.numbers drop constraint if exists numbers_category_fkey;
alter table public.numbers
  add constraint numbers_category_fkey
  foreign key (category) references public.categories(name)
  on update cascade on delete restrict;

comment on column public.numbers.category is
  'Название категории из public.categories (FK).';

-- 4. storefront_card: коллекция карточек + СМС.
alter table public.storefront_card
  add column if not exists sort_order integer not null default 0;
alter table public.storefront_card
  add column if not exists sms integer not null default 0;
alter table public.storefront_card
  add column if not exists sms_unlimited boolean not null default false;
alter table public.storefront_card
  drop constraint if exists storefront_card_id_check;

-- Проверки значений (добавляем идемпотентно через DO-блок).
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.storefront_card'::regclass
       and conname = 'storefront_card_sms_check'
  ) then
    alter table public.storefront_card
      add constraint storefront_card_sms_check check (sms >= 0);
  end if;
end $$;

-- Удаление карточек доступно только админу (политики DELETE раньше не было).
grant delete on public.storefront_card to authenticated;

drop policy if exists storefront_card_admin_delete on public.storefront_card;
create policy storefront_card_admin_delete
  on public.storefront_card
  for delete
  to authenticated
  using ((select public.is_admin()));

-- Существующая строка 'main' становится первой карточкой карусели.
update public.storefront_card
   set sort_order = 0,
       sms = 300,
       sms_unlimited = false
 where id = 'main';

-- Две карточки-заглушки, чтобы стопка из трёх работала сразу.
insert into public.storefront_card
  (id, sort_order, number, tariff_name, tariff_price, internet_gb, internet_unlimited,
   minutes, minutes_unlimited, sms, sms_unlimited, social_unlimited, active)
values
  ('card-premium', 1, '+7 925 555-55-55', 'МегаФон Премиум', 1290, 0, true,
   0, true, 0, true, true, true),
  ('card-start', 2, '+7 903 111-22-33', 'МегаФон Старт', 390, 15, false,
   300, false, 100, false, false, true)
on conflict (id) do nothing;

create index if not exists categories_name_idx on public.categories (name);
create index if not exists storefront_card_sort_order_idx
  on public.storefront_card (sort_order);
