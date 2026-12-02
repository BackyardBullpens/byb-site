-- Backyard Bullpens: database and access rules (Supabase / Postgres), version 2
-- Run this whole file once in Supabase > SQL Editor. It is safe to run again, and it also upgrades
-- the first version of the site (it removes that version's small test tables).
--
-- Who can do what:
--   Coach   : read and change everything (including reports, onboarding, injury history).
--   Athlete : read every athlete's card, history, leaderboards, protocols and eye-training setup.
--             Adds, edits and deletes ONLY the numbers on their own card: velocity, speed, power,
--             jump and arm care (athletes/<their slug>/velo|speed|power|cmj|arm/...).
--             Cannot read reports or onboarding (private), cannot change anyone's data.
--   Anyone not invited: sees nothing.

create extension if not exists pgcrypto;

-- ---------- retire version 1 tables ----------
drop table if exists public.entries, public.boosts, public.private_info, public.eye_drills,
                     public.eye_progress, public.protocols, public.athletes cascade;

-- ---------- who is who ----------
create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role    text not null check (role in ('athlete','coach')),
  slug    text unique,                       -- the athlete this login belongs to (null for coaches)
  created_at timestamptz not null default now()
);
create table if not exists public.invites (
  email   text primary key,
  role    text not null default 'athlete' check (role in ('athlete','coach')),
  slug    text,
  created_at timestamptz not null default now()
);

-- ---------- all app data: one table of documents, addressed by path ----------
-- e.g. athletes/justin-garcia/velo/2026-11-14, protocols/ankle-rehabilitation, reports/<id>
create table if not exists public.docs (
  path       text primary key check (path ~ '^[A-Za-z0-9_.~:@+-]+(/[A-Za-z0-9_.~:@+-]+)*$' and length(path) < 400),
  parent     text generated always as (regexp_replace(path, '/[^/]+$', '')) stored,
  id         text generated always as (regexp_replace(path, '^.*/', '')) stored,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists docs_parent_idx on public.docs(parent);

-- ---------- helpers ----------
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid()) $$;

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role = 'coach') $$;

-- link a new login to its invite
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invites%rowtype;
begin
  select * into inv from public.invites where lower(email) = lower(new.email);
  if found then
    insert into public.members(user_id, role, slug) values (new.id, inv.role, inv.slug)
      on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.my_slug() returns text
language sql stable security definer set search_path = public as
$$ select slug from public.members where user_id = auth.uid() $$;

-- the only paths an athlete may write: the five kinds of numbers on their own card
create or replace function public.own_card_path(p text) returns boolean
language sql stable security definer set search_path = public as
$$ select public.my_slug() is not null and p ~ ('^athletes/' || public.my_slug() || '/(velo|speed|power|cmj|arm)/[A-Za-z0-9_.-]+$') $$;

create or replace function public.touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before update on public.docs for each row execute function public.touch();

-- ---------- access rules ----------
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.docs    enable row level security;

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

drop policy if exists members_read  on public.members;
drop policy if exists members_coach on public.members;
drop policy if exists invites_coach on public.invites;
create policy members_read  on public.members for select to authenticated using (public.is_member());
create policy members_coach on public.members for all    to authenticated using (public.is_coach()) with check (public.is_coach());
create policy invites_coach on public.invites for all    to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists docs_coach      on public.docs;
drop policy if exists docs_read       on public.docs;
drop policy if exists docs_self_write on public.docs;
drop policy if exists docs_self_upd   on public.docs;
drop policy if exists docs_self_del   on public.docs;

create policy docs_coach on public.docs for all to authenticated
  using (public.is_coach()) with check (public.is_coach());

-- everyone on the team reads everything except the private areas
create policy docs_read on public.docs for select to authenticated
  using (public.is_member() and split_part(path, '/', 1) not in ('reports', 'onboarding', 'probe'));

-- an athlete writes only the numbers on their own card
create policy docs_self_write on public.docs for insert to authenticated
  with check (public.is_member() and public.own_card_path(path));
create policy docs_self_upd on public.docs for update to authenticated
  using (public.is_member() and public.own_card_path(path))
  with check (public.is_member() and public.own_card_path(path));
create policy docs_self_del on public.docs for delete to authenticated
  using (public.is_member() and public.own_card_path(path));
