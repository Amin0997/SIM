-- ============================================================================
-- MegaTon — 10. Явные категории тарифов для фильтров витрины
-- ----------------------------------------------------------------------------
-- Раньше принадлежность тарифа к фильтрам «Звонки» / «Интернет» / «Устройства»
-- вычислялась эвристикой по названию и основному пакету. Теперь категории
-- хранятся явно в `public.tariffs.categories` (массив, можно несколько).
--
-- Допустимые значения: 'calls', 'internet', 'devices'.
-- Существующие тарифы заполняются разово по прежней логике (+ «устройств» и
-- «модем»), после чего управляются из админки.
-- ============================================================================

alter table public.tariffs
  add column if not exists categories text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.tariffs'::regclass
       and conname = 'tariffs_categories_check'
  ) then
    alter table public.tariffs
      add constraint tariffs_categories_check
      check (categories <@ array['calls', 'internet', 'devices']::text[]);
  end if;
end $$;

-- Разово проставляем категории уже существующим тарифам, у которых массив пуст.
update public.tariffs t
set categories = coalesce(
  (
    select case
      when cardinality(computed) > 0 then computed
      else array['calls']::text[]
    end
    from (
      select array_remove(array[
        case
          when exists (select 1 from public.tariff_packages tp where tp.tariff_id = t.id)
               and (
                 (select tp.minutes from public.tariff_packages tp where tp.tariff_id = t.id order by tp.sort_order asc, tp.id asc limit 1) is null
                 or (select tp.minutes from public.tariff_packages tp where tp.tariff_id = t.id order by tp.sort_order asc, tp.id asc limit 1) >= 800
               )
            then 'calls'
          else null
        end,
        case
          when exists (select 1 from public.tariff_packages tp where tp.tariff_id = t.id)
               and (
                 (select tp.internet_gb from public.tariff_packages tp where tp.tariff_id = t.id order by tp.sort_order asc, tp.id asc limit 1) is null
                 or (select tp.internet_gb from public.tariff_packages tp where tp.tariff_id = t.id order by tp.sort_order asc, tp.id asc limit 1) >= 30
               )
            then 'internet'
          else null
        end,
        case
          when lower(t.name) ~ '(роутер|планшет|детск|устройств|модем)' then 'devices'
          else null
        end
      ], null) as computed
    ) s
  ),
  array['calls']::text[]
)
where cardinality(t.categories) = 0;

comment on column public.tariffs.categories is
  'Категории тарифа для фильтров витрины: calls («Звонки»), internet («Интернет»), devices («Устройства»). Можно несколько.';
