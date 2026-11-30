-- ============================================================================
-- MegaTon — 01. Базовая схема
-- ----------------------------------------------------------------------------
-- Проект: интернет-витрина номеров и тарифов МегаФона (MegaTon).
-- Бэкенд: Supabase Cloud (Postgres 15+ / PostgREST / Supabase Auth / RLS).
--
-- Что создаётся:
--   * admin_users  — список админов (uid из auth.users);
--   * numbers      — каталог номеров (+ generated final_price);
--   * tariffs      — каталог тарифов;
--   * tariff_packages — пакеты тарифа (нормализованно, без JSON-массивов);
--   * orders       — заказы (customer — jsonb-снимок, total — сумма);
--   * order_items  — позиции заказа (снимок цен на момент оформления);
--   * служебные функции: set_updated_at(), generate_order_id(), is_admin();
--   * индексы и триггер updated_at.
--
-- ВАЖНО: поля format/formats в модели НЕТ — каждый номер и каждый тариф
-- доступен и как eSIM, и в салоне МегаФона.
--
-- Идемпотентность: IF NOT EXISTS / CREATE OR REPLACE / DROP ... IF EXISTS.
-- Повторный прогон файла не ломает базу и не теряет данные.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Расширение pg_trgm (опционально) для быстрого поиска по цифрам номера.
--    На Supabase расширения принято ставить в схему extensions.
--    Если расширение недоступно (например, self-hosted без contrib) — не
--    падаем: каталог из 24 номеров прекрасно ищется и без trigram-индексов.
-- ----------------------------------------------------------------------------
do $block$
begin
  begin
    create schema if not exists extensions;
    create extension if not exists pg_trgm with schema extensions;
  exception
    when others then
      raise warning 'pg_trgm недоступен, trigram-индексы будут пропущены: %', sqlerrm;
  end;
end;
$block$;

-- ----------------------------------------------------------------------------
-- 1. Служебные функции
-- ----------------------------------------------------------------------------

-- Триггерная функция: поддерживает updated_at в актуальном состоянии.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'BEFORE UPDATE trigger: проставляет updated_at = now().';

-- EXECUTE для триггерной функции клиентам не нужен (триггер срабатывает
-- независимо от привилегий на функцию).
revoke all on function public.set_updated_at() from public;

-- Генерация человекочитаемого id заказа в формате MT-XXXX.
-- Алфавит без визуально неоднозначных символов I, O, 0, 1.
-- Advisory-лок сериализует выдачу id в рамках транзакции: два параллельных
-- create_order не смогут выбрать одинаковый суффикс.
create or replace function public.generate_order_id()
returns text
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  c_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix  text;
  v_pos     integer;
  v_attempt integer;
  v_id      text;
begin
  perform pg_advisory_xact_lock(hashtext('megaton.orders.generate_order_id'));

  for v_attempt in 1..100 loop
    v_suffix := '';
    for v_pos in 1..4 loop
      v_suffix := v_suffix
        || substr(c_alphabet, 1 + floor(random() * length(c_alphabet))::integer, 1);
    end loop;

    v_id := 'MT-' || v_suffix;
    if not exists (select 1 from public.orders o where o.id = v_id) then
      return v_id;
    end if;
  end loop;

  -- Практически недостижимый фолбэк: 6 hex-символов из UUID.
  return 'MT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
end;
$$;

comment on function public.generate_order_id() is
  'Возвращает уникальный id заказа MT-XXXX (A-Z без I/O + 2-9).';

revoke all on function public.generate_order_id() from public;

-- ----------------------------------------------------------------------------
-- 2. Админы
-- ----------------------------------------------------------------------------
-- Администратор — это пользователь Supabase Auth, чей uid добавлен в эту
-- таблицу. Пароль/сессию полностью обслуживает Supabase Auth; своих паролей
-- и хэшей в проекте нет.
create table if not exists public.admin_users (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Админы админки MegaTon: id = auth.users.id. Один владелец проекта, добавляется вручную по README.';

create index if not exists admin_users_email_idx on public.admin_users (email);

-- Проверка «текущий пользователь — админ». SECURITY DEFINER, чтобы политики
-- RLS могли читать admin_users от имени владельца функции (у anon нет прав
-- на эту таблицу). search_path зафиксирован — защита от подмены схемы.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.admin_users a
     where a.id = auth.uid()
  );
$$;

comment on function public.is_admin() is
  'true, если uid текущей сессии есть в public.admin_users. Используется политиками RLS и RPC.';

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 3. Номера
-- ----------------------------------------------------------------------------
create table if not exists public.numbers (
  id               text primary key,
  -- Человекочитаемый номер: '+7 925 999-99-99'.
  number           text not null unique,
  -- 10 цифр без кода страны: '9259999999'. Уникальность ловит дубли номеров.
  digits           text not null unique,
  -- Последние 4 цифры (поиск «по последним цифрам» на витрине).
  suffix           text not null,
  base_price       integer not null check (base_price >= 0),
  discount_percent integer not null default 0
    check (discount_percent between 0 and 90),
  manual_price     integer
    check (manual_price is null or manual_price >= 0),
  -- Итоговая цена: ручная цена перекрывает базовую и скидку.
  -- Generated-колонка: клиент не может её подменить/прислать.
  final_price      integer generated always as (
    coalesce(manual_price, round(base_price * (1 - discount_percent / 100.0))::integer)
  ) stored,
  category         text not null
    check (category in ('красивые', 'зеркальные', 'простые')),
  tags             text[] not null default '{}',
  description      text,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.numbers is
  'Каталог номеров MegaTon. format/formats отсутствует: номер доступен и как eSIM, и в салоне.';
comment on column public.numbers.final_price is
  'Итоговая цена: coalesce(manual_price, round(base_price * (1 - discount_percent/100))).';

-- ----------------------------------------------------------------------------
-- 4. Тарифы
-- ----------------------------------------------------------------------------
create table if not exists public.tariffs (
  id          text primary key,
  name        text not null,
  -- Абонентская плата, ₽/мес.
  price       integer not null check (price >= 0),
  -- Старая цена для зачёркивания, null — скидки нет.
  old_price   integer check (old_price is null or old_price >= 0),
  description text not null default '',
  -- Бейдж «хит» (не сортировка).
  popular     boolean not null default false,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.tariffs is
  'Каталог тарифов MegaTon. formats отсутствует: тариф подключается и как eSIM, и в салоне.';

-- Пакеты тарифа. Нормализованная таблица вместо JSON-массива: удобно
-- фильтровать/редактировать в админке и вкладывать через PostgREST
-- (select=*,tariff_packages(*)).
create table if not exists public.tariff_packages (
  id               text primary key,
  tariff_id        text not null references public.tariffs (id) on delete cascade,
  title            text not null,
  -- null = «Безлимит».
  internet_gb      integer check (internet_gb is null or internet_gb >= 0),
  -- null = «Безлимит».
  minutes          integer check (minutes is null or minutes >= 0),
  social_unlimited boolean not null default false,
  price_addon      integer not null default 0 check (price_addon >= 0),
  -- Порядок вывода в пределах тарифа.
  sort_order       integer not null default 0
);

comment on table public.tariff_packages is
  'Пакеты тарифа; internet_gb/minutes = NULL означают «Безлимит».';

-- ----------------------------------------------------------------------------
-- 5. Заказы
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  -- MT-XXXX генерирует public.generate_order_id().
  id           text primary key default public.generate_order_id(),
  created_at   timestamptz not null default now(),
  status       text not null default 'new'
    check (status in ('new', 'completed')),
  completed_at timestamptz,
  -- Снимок контактов покупателя:
  -- {name, phone, email, city, delivery: 'eSIM'|'салон',
  --  preferredContact: 'whatsapp'|'telegram'|'max'|'call'}
  customer     jsonb not null,
  -- Итоговая сумма заказа, ₽ (считает БД, не клиент).
  total        integer not null default 0 check (total >= 0),

  constraint orders_customer_shape_check check (
    jsonb_typeof(customer) = 'object'
    and customer ? 'name'
    and customer ? 'phone'
    and customer ? 'email'
    and customer ? 'city'
    and customer ? 'delivery'
    and customer ? 'preferredContact'
    and customer ->> 'delivery' in ('eSIM', 'салон')
    and customer ->> 'preferredContact' in ('whatsapp', 'telegram', 'max', 'call')
  ),
  constraint orders_completed_at_check check (
    (status = 'new' and completed_at is null)
    or (status = 'completed' and completed_at is not null)
  )
);

comment on table public.orders is
  'Заказы витрины. Создаются только через RPC create_order(); цены считает БД.';

create table if not exists public.order_items (
  id         bigint generated always as identity primary key,
  order_id   text not null references public.orders (id) on delete cascade,
  kind       text not null check (kind in ('number', 'tariff')),
  -- id номера (numbers.id) или тарифа (tariffs.id) на момент оформления.
  ref_id     text not null,
  -- Снимок названия на момент оформления: '+7 925 777-77-77' / 'МегаФон Оптимум'.
  title      text not null,
  subtitle   text,
  qty        integer not null check (qty between 1 and 10),
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total >= 0)
);

comment on table public.order_items is
  'Позиции заказа — снимок цен на момент оформления; создаются только через create_order().';

-- ----------------------------------------------------------------------------
-- 6. Индексы
-- ----------------------------------------------------------------------------
-- Витрина: выборка активных номеров по категории.
create index if not exists numbers_active_category_idx on public.numbers (active, category);
-- Поиск по последним цифрам.
create index if not exists numbers_suffix_idx on public.numbers (suffix);
-- Витрина тарифов: активные + бейдж «хит».
create index if not exists tariffs_active_popular_idx on public.tariffs (active, popular);
-- Вложенные пакеты и позиции заказа.
create index if not exists tariff_packages_tariff_id_idx on public.tariff_packages (tariff_id);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
-- Админка: фильтр по статусу и сортировка «сначала новые».
create index if not exists orders_status_created_at_idx on public.orders (status, created_at desc);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- Поиск по цифрам номера: trigram-индексы ставятся только если pg_trgm реально
-- установлен (на Supabase — в схеме extensions). Операторный класс
-- квалифицируется схемой динамически, чтобы работать при любой схеме установки.
do $block$
declare
  v_trgm_schema text;
begin
  select n.nspname
    into v_trgm_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'pg_trgm';

  if v_trgm_schema is not null then
    execute format(
      'create index if not exists numbers_digits_trgm_idx '
      'on public.numbers using gin (digits %I.gin_trgm_ops)',
      v_trgm_schema
    );
    execute format(
      'create index if not exists numbers_number_trgm_idx '
      'on public.numbers using gin (number %I.gin_trgm_ops)',
      v_trgm_schema
    );
  else
    raise notice 'pg_trgm не установлен — trigram-индексы для numbers пропущены.';
  end if;
end;
$block$;

-- ----------------------------------------------------------------------------
-- 7. Триггеры updated_at
-- ----------------------------------------------------------------------------
drop trigger if exists numbers_set_updated_at on public.numbers;
create trigger numbers_set_updated_at
  before update on public.numbers
  for each row execute function public.set_updated_at();

drop trigger if exists tariffs_set_updated_at on public.tariffs;
create trigger tariffs_set_updated_at
  before update on public.tariffs
  for each row execute function public.set_updated_at();
