-- ============================================================================
-- MegaTon — 06. Карточка-витрина на главной (storefront_card)
-- ----------------------------------------------------------------------------
-- Зачем: справа в герое главной страницы раньше была статичная заглушка
-- (номер + пакеты). Теперь админ заполняет её в разделе «Витрина» админки:
-- номер, название и цена тарифа, интернет/минуты, отдельные тоглы «Безлимит» и
-- «Безлимит на соцсети», а также флаг «Показывать на главной».
--
-- Модель: одна строка с id = 'main'. Это рекламная плашка, а не товар каталога:
-- заказ из неё не создаётся, поэтому внешних ключей нет.
--
-- Права:
--   * anon/authenticated — SELECT (витрина); anon видит только active = true;
--   * authenticated (админ) — SELECT/INSERT/UPDATE через is_admin();
--   * DELETE не выдаём: строка одна и должна существовать всегда (upsert).
--
-- Идемпотентность: create table if not exists, drop policy/trigger if exists,
-- insert ... on conflict do nothing — повторный прогон безопасен.
-- ============================================================================

-- 1. Таблица (одна строка, id = 'main').
create table if not exists public.storefront_card (
  id                 text primary key default 'main' check (id = 'main'),
  number             text not null,
  tariff_name        text not null default '',
  tariff_price       integer check (tariff_price is null or tariff_price >= 0),
  internet_gb        integer not null default 30 check (internet_gb >= 0),
  internet_unlimited boolean not null default false,
  minutes            integer not null default 600 check (minutes >= 0),
  minutes_unlimited  boolean not null default false,
  social_unlimited   boolean not null default true,
  active             boolean not null default true,
  updated_at         timestamptz not null default now()
);

comment on table public.storefront_card is
  'Карточка-витрина в герое главной: номер, тариф и пакеты (одна строка id = main).';
comment on column public.storefront_card.tariff_price is
  'Абонентская плата, ₽/мес; NULL — цену на карточке не показывать.';
comment on column public.storefront_card.active is
  'false — на главной показывается заглушка по умолчанию, карточка скрыта.';

-- 2. updated_at — тем же триггером, что у numbers/tariffs.
drop trigger if exists storefront_card_set_updated_at on public.storefront_card;
create trigger storefront_card_set_updated_at
  before update on public.storefront_card
  for each row execute function public.set_updated_at();

-- 3. Привилегии ролей (RLS — основная граница, права минимизируем).
revoke all on public.storefront_card from anon, authenticated;
grant select on public.storefront_card to anon;
grant select, insert, update on public.storefront_card to authenticated;
grant all on public.storefront_card to service_role;

-- 4. RLS.
alter table public.storefront_card enable row level security;

drop policy if exists storefront_card_public_select on public.storefront_card;
create policy storefront_card_public_select
  on public.storefront_card
  for select
  to anon, authenticated
  using (active or (select public.is_admin()));

drop policy if exists storefront_card_admin_insert on public.storefront_card;
create policy storefront_card_admin_insert
  on public.storefront_card
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists storefront_card_admin_update on public.storefront_card;
create policy storefront_card_admin_update
  on public.storefront_card
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 5. Заглушка по умолчанию: та же, что раньше была в вёрстке героя.
insert into public.storefront_card
  (id, number, tariff_name, tariff_price, internet_gb, internet_unlimited,
   minutes, minutes_unlimited, social_unlimited, active)
values
  ('main', '+7 999 777-77-77', 'МегаФон Оптимум', 599, 30, false,
   600, false, true, true)
on conflict (id) do nothing;
