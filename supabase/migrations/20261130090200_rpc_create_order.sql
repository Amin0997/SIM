-- ============================================================================
-- MegaTon — 03. RPC create_order(payload jsonb)
-- ----------------------------------------------------------------------------
-- Публичное оформление заказа с витрины (работает для anon — без логина).
--
-- ВХОД (payload jsonb) — ровно тот же контракт, что у REST POST /api/orders:
--   {
--     "customer": {
--       "name":  "Иван",
--       "phone": "+7 999 123-45-67",         -- нормализуется до 10 цифр
--       "email": "ivan@example.com",
--       "city":  "Москва",
--       "delivery": "eSIM" | "салон",
--       "preferredContact": "whatsapp" | "telegram" | "max" | "call"  -- опц., default 'call'
--     },
--     "items": [
--       {"kind": "number", "id": "megafon-9999999", "qty": 1},
--       {"kind": "tariff", "id": "mf-optimum",      "qty": 2}
--     ]
--   }
--
-- ЦЕНЫ И ИТОГ КЛИЕНТ НЕ ПРИСЫЛАЕТ: БД сама берёт numbers.final_price и
-- tariffs.price на момент оформления и сохраняет снимок в order_items.
-- qty номера обязан быть 1 (номера не штучный товар), дубли номеров в одном
-- заказе запрещены; неактивные номер/тариф — ошибка *_inactive.
--
-- ВЫХОД (jsonb-объект):
--   {
--     "id": "MT-AB12",
--     "created_at": "2026-11-30T20:00:00.123+00:00",
--     "status": "new",
--     "completed_at": null,
--     "total": 12345,
--     "customer": {name, phone, email, city, delivery, preferredContact},
--     "items": [
--       {"id": 1, "kind": "number", "ref_id": "megafon-9999999",
--        "title": "+7 925 999-99-99", "subtitle": null, "qty": 1,
--        "unit_price": 17900, "line_total": 17900}
--     ]
--   }
--
-- ОШИБКИ (error.message — машинный код, details уточняет поле/id):
--   invalid_payload, invalid_customer, invalid_items, empty_cart,
--   too_many_items, invalid_item, invalid_item_kind, invalid_item_id,
--   invalid_qty, number_qty_invalid, duplicate_number, number_not_found,
--   number_inactive, tariff_not_found, tariff_inactive.
-- ============================================================================

create or replace function public.create_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  c_max_items constant integer := 30;

  v_customer   jsonb;
  v_items      jsonb;
  v_name       text;
  v_phone      text;
  v_email      text;
  v_city       text;
  v_delivery   text;
  v_preferred  text;

  v_item       jsonb;
  v_kind       text;
  v_ref_id     text;
  v_qty        integer;
  v_title      text;
  v_unit_price integer;
  v_line_total integer;
  v_item_id    bigint;
  v_item_count integer;
  v_total      integer := 0;
  v_items_out  jsonb := '[]'::jsonb;
  v_seen       text[] := '{}';

  v_number     public.numbers%rowtype;
  v_tariff     public.tariffs%rowtype;

  v_order_id    text;
  v_created_at  timestamptz;
  v_customer_out jsonb;
begin
  -- 1. payload ---------------------------------------------------------------
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using detail = 'payload должен быть JSON-объектом';
  end if;

  -- 2. customer --------------------------------------------------------------
  v_customer := payload -> 'customer';
  if v_customer is null or jsonb_typeof(v_customer) <> 'object' then
    raise exception 'invalid_customer' using detail = 'customer должен быть JSON-объектом';
  end if;

  v_name := btrim(coalesce(v_customer ->> 'name', ''));
  if v_name = '' then
    raise exception 'invalid_customer' using detail = 'customer.name: обязательное поле';
  end if;
  if length(v_name) > 120 then
    raise exception 'invalid_customer' using detail = 'customer.name: не больше 120 символов';
  end if;

  -- Телефон нормализуется как в REST-слое: только цифры; у 11-значного номера
  -- отбрасывается ведущая 7/8. В БД хранятся 10 цифр: '9991234567'.
  v_phone := regexp_replace(coalesce(v_customer ->> 'phone', ''), '[^0-9]', '', 'g');
  if length(v_phone) = 11 and left(v_phone, 1) in ('7', '8') then
    v_phone := substr(v_phone, 2);
  end if;
  if v_phone !~ '^[0-9]{10}$' then
    raise exception 'invalid_customer' using detail = 'customer.phone: ожидается +7 999 123-45-67';
  end if;

  v_email := btrim(coalesce(v_customer ->> 'email', ''));
  if v_email = '' or length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then
    raise exception 'invalid_customer' using detail = 'customer.email: некорректный адрес';
  end if;

  v_city := btrim(coalesce(v_customer ->> 'city', ''));
  if v_city = '' then
    raise exception 'invalid_customer' using detail = 'customer.city: обязательное поле';
  end if;
  if length(v_city) > 80 then
    raise exception 'invalid_customer' using detail = 'customer.city: не больше 80 символов';
  end if;

  v_delivery := v_customer ->> 'delivery';
  if v_delivery is null or v_delivery not in ('eSIM', 'салон') then
    raise exception 'invalid_customer' using detail = 'customer.delivery: eSIM или салон';
  end if;

  v_preferred := nullif(btrim(coalesce(v_customer ->> 'preferredContact', '')), '');
  if v_preferred is null then
    v_preferred := 'call';  -- дефолт применяется на сервере, как в REST
  end if;
  if v_preferred not in ('whatsapp', 'telegram', 'max', 'call') then
    raise exception 'invalid_customer'
      using detail = 'customer.preferredContact: whatsapp, telegram, max или call';
  end if;

  v_customer_out := jsonb_build_object(
    'name', v_name,
    'phone', v_phone,
    'email', v_email,
    'city', v_city,
    'delivery', v_delivery,
    'preferredContact', v_preferred
  );

  -- 3. items (валидация ДО записи в БД) --------------------------------------
  v_items := payload -> 'items';
  if v_items is null or jsonb_typeof(v_items) <> 'array' then
    raise exception 'invalid_items' using detail = 'items должен быть массивом';
  end if;

  v_item_count := jsonb_array_length(v_items);
  if v_item_count = 0 then
    raise exception 'empty_cart' using detail = 'корзина пуста';
  end if;
  if v_item_count > c_max_items then
    raise exception 'too_many_items' using detail = format('максимум %s позиций', c_max_items);
  end if;

  -- 4. Создание заказа. Любое исключение ниже откатывает транзакцию целиком,
  --    поэтому «частичный» заказ в базе появиться не может.
  v_order_id := public.generate_order_id();
  v_created_at := clock_timestamp();

  insert into public.orders (id, created_at, status, completed_at, customer, total)
  values (v_order_id, v_created_at, 'new', null, v_customer_out, 0);

  for v_item in
    select je.value from jsonb_array_elements(v_items) as je(value)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'invalid_item' using detail = 'позиция должна быть JSON-объектом';
    end if;

    v_kind := v_item ->> 'kind';
    if v_kind is null or v_kind not in ('number', 'tariff') then
      raise exception 'invalid_item_kind' using detail = coalesce(v_kind, 'null');
    end if;

    v_ref_id := btrim(coalesce(v_item ->> 'id', ''));
    if v_ref_id = '' then
      raise exception 'invalid_item_id' using detail = 'id позиции обязателен';
    end if;
    if length(v_ref_id) > 80 then
      raise exception 'invalid_item_id' using detail = 'id позиции длиннее 80 символов';
    end if;

    if (v_item ->> 'qty') is null or (v_item ->> 'qty') !~ '^([1-9]|10)$' then
      raise exception 'invalid_qty' using detail = v_ref_id;
    end if;
    v_qty := (v_item ->> 'qty')::integer;

    if v_kind = 'number' then
      -- Один номер = один экземпляр; повтор номера в заказе запрещён.
      if v_qty <> 1 then
        raise exception 'number_qty_invalid' using detail = v_ref_id;
      end if;
      if v_ref_id = any (v_seen) then
        raise exception 'duplicate_number' using detail = v_ref_id;
      end if;
      v_seen := array_append(v_seen, v_ref_id);

      select * into v_number from public.numbers n where n.id = v_ref_id;
      if not found then
        raise exception 'number_not_found' using detail = v_ref_id;
      end if;
      if not v_number.active then
        raise exception 'number_inactive' using detail = v_ref_id;
      end if;

      v_title := v_number.number;
      v_unit_price := v_number.final_price;
    else
      select * into v_tariff from public.tariffs t where t.id = v_ref_id;
      if not found then
        raise exception 'tariff_not_found' using detail = v_ref_id;
      end if;
      if not v_tariff.active then
        raise exception 'tariff_inactive' using detail = v_ref_id;
      end if;

      v_title := v_tariff.name;
      v_unit_price := v_tariff.price;
    end if;

    v_line_total := v_unit_price * v_qty;

    insert into public.order_items
      (order_id, kind, ref_id, title, subtitle, qty, unit_price, line_total)
    values
      (v_order_id, v_kind, v_ref_id, v_title, null, v_qty, v_unit_price, v_line_total)
    returning id into v_item_id;

    v_items_out := v_items_out || jsonb_build_array(
      jsonb_build_object(
        'id', v_item_id,
        'kind', v_kind,
        'ref_id', v_ref_id,
        'title', v_title,
        'subtitle', null,
        'qty', v_qty,
        'unit_price', v_unit_price,
        'line_total', v_line_total
      )
    );

    v_total := v_total + v_line_total;
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'created_at', v_created_at,
    'status', 'new',
    'completed_at', null,
    'total', v_total,
    'customer', v_customer_out,
    'items', v_items_out
  );
end;
$$;

comment on function public.create_order(jsonb) is
  'Публичное оформление заказа: валидирует customer/items, сам считает цены и итог, создаёт orders + order_items.';

-- Витрина вызывает функцию без логина.
revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated, service_role;
