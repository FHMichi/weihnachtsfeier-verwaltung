-- Erst den Auth-Benutzer anlegen. UUID unten durch dessen User UID ersetzen.
-- Keine service_role-Schlüssel im Frontend verwenden.
begin;
create table if not exists public.registrations (
  id bigint primary key check (id > 0),
  completed_on date not null,
  name text not null check (length(trim(name)) > 0),
  affiliation text not null,
  program text not null default '',
  food text not null default '',
  email text not null default '',
  paid boolean not null default false,
  amount numeric(12,2) check (amount >= 0),
  reminder_sent boolean not null default false,
  confirmation_sent boolean not null default false
);
alter table public.registrations enable row level security;
revoke all on public.registrations from anon, authenticated;
grant select, insert on public.registrations to authenticated;
grant update (completed_on,name,affiliation,program,food,email,paid,amount,reminder_sent,confirmation_sent) on public.registrations to authenticated;
drop policy if exists admin_access on public.registrations;
-- WICHTIG: die Null-UUID durch die UID des Admin-Kontos ersetzen (einmalig).
create policy admin_access on public.registrations for all to authenticated
using ((select auth.uid()) = '42644143-d550-454a-b907-02402277e4ac'::uuid)
with check ((select auth.uid()) = '42644143-d550-454a-b907-02402277e4ac'::uuid);
-- Optionale Live-Aktualisierung für andere geöffnete Browser.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='registrations') then
    alter publication supabase_realtime add table public.registrations;
  end if;
end $$;
commit;
