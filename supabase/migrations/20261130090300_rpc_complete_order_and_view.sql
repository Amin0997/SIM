-- ============================================================================
-- MegaTon — 04. RPC complete_order(order_id text) + view orders_with_items
-- ----------------------------------------------------------------------------
-- complete_order — перенос заказа из «Заказы» в «Историю» (new -> completed).
-- Доступна только админу: uid текущей сессии обязан быть в public.admin_users.
-- Повторное завершение — исключение 'already_completed' (на фронте маппится
-- в HTTP 409), несуществующий заказ — 'order_not_found' (404).
--
-- ВХОД:  order_id text, например 'MT-AB12'
-- ВЫХОД: jsonb-объект заказа в том же формате, что и у create_order
--        (id, created_at, status='completed', completed_at, total, customer, items).
-- ОШИБКИ: not_authenticated, not_admin, order_not_found, already_completed.
--
-- view public.orders_with_items — удобное чтение заказов одним запросом:
--   select * from public.orders_with_items order by created_at desc;
-- Эквивалент PostgREST nested select orders?select=*,order_items(*).
-- View создаётся с security_invoker = true, поэтому RLS таблиц orders/
-- order_items применяется к вызывающей роли (anon не увидит ничего).
-- ============================================================================

create or replace function public.complete_order(order_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid   uuid := auth.uid();
  v_id    text;
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  -- 1. Только авторизованный админ.
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  -- 2. Ищем заказ и блокируем строку, чтобы два параллельных завершения не
  --    «перетёрли» друг друга: второй получит already_completed.
  v_id := btrim(coalesce(order_id, ''));
  if v_id = '' then
    raise exception 'order_not_found' using detail = 'order_id пуст';
  end if;

  select * into v_order
    from public.orders o
   where o.id = v_id
   for update;

  if not found then
    raise exception 'order_not_found' using detail = v_id;
  end if;
  if v_order.status = 'completed' then
    raise exception 'already_completed' using detail = v_id;
  end if;

  -- 3. Завершаем: status + completed_at (CHECK-констрейнт требует оба поля).
  update public.orders
     set status = 'completed',
         completed_at = clock_timestamp()
   where id = v_id;

  select * into v_order from public.orders o where o.id = v_id;

  -- 4. Позиции заказа (снимок на момент оформления).
  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', i.id,
               'kind', i.kind,
               'ref_id', i.ref_id,
               'title', i.title,
               'subtitle', i.subtitle,
               'qty', i.qty,
               'unit_price', i.unit_price,
               'line_total', i.line_total
             )
             order by i.id
           ),
           '[]'::jsonb
         )
    into v_items
    from public.order_items i
   where i.order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'created_at', v_order.created_at,
    'status', v_order.status,
    'completed_at', v_order.completed_at,
    'total', v_order.total,
    'customer', v_order.customer,
    'items', v_items
  );
end;
$$;

comment on function public.complete_order(text) is
  'Админское завершение заказа new -> completed. Повтор — already_completed, нет заказа — order_not_found.';

-- anon вызывать не должен: функция всё равно ответит not_authenticated, но
-- исполнить её разрешаем только authenticated (и service_role).
revoke all on function public.complete_order(text) from public;
grant execute on function public.complete_order(text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- View «заказ + позиции» для админки: один запрос вместо двух.
-- ----------------------------------------------------------------------------
create or replace view public.orders_with_items
with (security_invoker = true) as
select
  o.id,
  o.created_at,
  o.status,
  o.completed_at,
  o.total,
  o.customer,
  coalesce(
    (
      select jsonb_agg(
               jsonb_build_object(
                 'id', i.id,
                 'kind', i.kind,
                 'ref_id', i.ref_id,
                 'title', i.title,
                 'subtitle', i.subtitle,
                 'qty', i.qty,
                 'unit_price', i.unit_price,
                 'line_total', i.line_total
               )
               order by i.id
             )
        from public.order_items i
       where i.order_id = o.id
    ),
    '[]'::jsonb
  ) as items
from public.orders o;

comment on view public.orders_with_items is
  'Заказы с вложенным массивом позиций (items jsonb). security_invoker => RLS orders/order_items действует на вызывающую роль.';

revoke all on public.orders_with_items from public;
grant select on public.orders_with_items to authenticated, service_role;
