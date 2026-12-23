-- ======================================================================
-- SWEET CRAVINGS - one-time database setup
-- 1) Change the email on the line marked "CHANGE THIS" to YOUR admin email
-- 2) Supabase > SQL Editor > New query > paste everything > Run
-- ======================================================================

-- tables ---------------------------------------------------------------
create table if not exists public.categories (
  name        text primary key,
  img         text default '',
  created_at  timestamptz default now()
);

create table if not exists public.cakes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  price       integer default 0,
  categories  text[] default '{}',
  description text default '',
  details     text[] default '{}',
  images      text[] default '{}',
  published   boolean default true,
  created_at  timestamptz default now()
);

alter table public.categories enable row level security;
alter table public.cakes      enable row level security;

-- photo storage bucket (public so photos show on the website) ----------
insert into storage.buckets (id, name, public)
values ('cake-photos', 'cake-photos', true)
on conflict (id) do nothing;

-- security rules: everyone can READ, only YOUR email can WRITE ---------
do $do$
declare
  admin_email text := 'sannidha4001@gmail.com';   -- <<< CHANGE THIS to your admin email
begin
  drop policy if exists "read categories" on public.categories;
  drop policy if exists "admin categories" on public.categories;
  drop policy if exists "read cakes" on public.cakes;
  drop policy if exists "admin cakes" on public.cakes;
  drop policy if exists "read photos" on storage.objects;
  drop policy if exists "admin photos" on storage.objects;

  create policy "read categories" on public.categories for select using (true);
  create policy "read photos" on storage.objects for select
    using (bucket_id = 'cake-photos');

  execute format($p$create policy "read cakes" on public.cakes for select
    using (published = true or (auth.jwt() ->> 'email') = %1$L)$p$, admin_email);

  execute format($p$create policy "admin categories" on public.categories for all to authenticated
    using ((auth.jwt() ->> 'email') = %1$L) with check ((auth.jwt() ->> 'email') = %1$L)$p$, admin_email);
  execute format($p$create policy "admin cakes" on public.cakes for all to authenticated
    using ((auth.jwt() ->> 'email') = %1$L) with check ((auth.jwt() ->> 'email') = %1$L)$p$, admin_email);
  execute format($p$create policy "admin photos" on storage.objects for all to authenticated
    using (bucket_id = 'cake-photos' and (auth.jwt() ->> 'email') = %1$L)
    with check (bucket_id = 'cake-photos' and (auth.jwt() ->> 'email') = %1$L)$p$, admin_email);
end
$do$;