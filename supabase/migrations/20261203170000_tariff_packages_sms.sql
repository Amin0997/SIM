-- ============================================================================
-- MegaTon — 09. СМС в пакетах тарифов
-- ----------------------------------------------------------------------------
-- К интернету и минутам добавляется СМС. По аналогии с existing-полями:
--   * число — количество СМС;
--   * NULL — «Безлимит»;
--   * default 0 — старые пакеты и старый клиент получают 0 СМС, а не безлимит.
-- ============================================================================

alter table public.tariff_packages
  add column if not exists sms integer;

-- Существующие пакеты трактуем как «0 СМС» (а не как безлимит из NULL).
update public.tariff_packages set sms = 0 where sms is null;

alter table public.tariff_packages
  alter column sms set default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.tariff_packages'::regclass
       and conname = 'tariff_packages_sms_check'
  ) then
    alter table public.tariff_packages
      add constraint tariff_packages_sms_check check (sms is null or sms >= 0);
  end if;
end $$;

comment on column public.tariff_packages.sms is
  'СМС в пакете; NULL = «Безлимит».';
