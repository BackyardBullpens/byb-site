-- Backyard Bullpens: database and access rules (Supabase / Postgres)
-- Run this whole file once in Supabase > SQL Editor.
-- Who can do what:
--   Coach   : read and change everything.
--   Athlete : read every athlete's profile and numbers, add / edit / delete ONLY their own
--             numbers (velocity, speed, power, jump, arm care), read and write only their own
--             private info and eye-training progress. Nothing else.
--   Anyone not invited: sees nothing.

create extension if not exists pgcrypto;

-- ---------- who is who ----------
create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role    text not null check (role in ('athlete','coach')),
  slug    text unique,                       -- the athlete this login belongs to (null for coaches)
  created_at timestamptz not null default now()
);

-- Coaches add an invite (email + athlete); when that person creates an account with that
-- email, they are linked automatically. Uninvited emails get no access.
create table if not exists public.invites (
  email   text primary key,
  role    text not null default 'athlete' check (role in ('athlete','coach')),
  slug    text,
  created_at timestamptz not null default now()
);

create table if not exists public.athletes (
  slug  text primary key check (slug ~ '^[a-z0-9-]+$'),
  name  text not null,
  created_at timestamptz not null default now()
);

-- ---------- the numbers ----------
-- kind: velo | speed | power | cmj | arm   (athletes may write these for themselves)
--       snap                                (full test report, onboarding: coach only)
create table if not exists public.entries (
  id         bigint generated always as identity primary key,
  slug       text not null references public.athletes(slug) on delete cascade,
  kind       text not null check (kind in ('velo','speed','power','cmj','arm','snap')),
  date       date not null,
  data       jsonb not null default '{}'::jsonb,
  created_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (slug, kind, date)
);
create index if not exists entries_slug_idx on public.entries(slug, kind, date);

-- power boosts and penalties (coach only to change; everyone can see the result)
create table if not exists public.boosts (
  id    bigint generated always as identity primary key,
  slug  text not null references public.athletes(slug) on delete cascade,
  data  jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists boosts_slug_idx on public.boosts(slug);

-- injury history and anything else private to the athlete and coaches
create table if not exists public.private_info (
  slug text primary key references public.athletes(slug) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- eye training
create table if not exists public.eye_drills (
  id   text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.eye_progress (
  user_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  drill_id text not null,
  level    int  not null check (level between 0 and 11),
  best     int,
  count    int  not null default 1,
  last_on  date not null default current_date,
  primary key (user_id, drill_id, level)
);

-- protocols library
create table if not exists public.protocols (
  id   text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- helpers ----------
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid()) $$;

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role = 'coach') $$;

create or replace function public.my_slug() returns text
language sql stable security definer set search_path = public as
$$ select slug from public.members where user_id = auth.uid() $$;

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

-- keep updated_at honest
create or replace function public.touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before update on public.entries for each row execute function public.touch();

-- ---------- access rules ----------
alter table public.members       enable row level security;
alter table public.invites       enable row level security;
alter table public.athletes      enable row level security;
alter table public.entries       enable row level security;
alter table public.boosts        enable row level security;
alter table public.private_info  enable row level security;
alter table public.eye_drills    enable row level security;
alter table public.eye_progress  enable row level security;
alter table public.protocols     enable row level security;

-- nobody anonymous gets anything
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- members: everyone signed in can see who is who; only coaches change it
create policy members_read   on public.members for select to authenticated using (public.is_member());
create policy members_coach  on public.members for all    to authenticated using (public.is_coach()) with check (public.is_coach());

create policy invites_coach  on public.invites for all to authenticated using (public.is_coach()) with check (public.is_coach());

-- athletes: everyone reads, coaches change
create policy athletes_read  on public.athletes for select to authenticated using (public.is_member());
create policy athletes_coach on public.athletes for all    to authenticated using (public.is_coach()) with check (public.is_coach());

-- entries: everyone reads; an athlete writes only their own self-reported kinds; coaches write all
create policy entries_read   on public.entries for select to authenticated using (public.is_member());
create policy entries_coach  on public.entries for all    to authenticated using (public.is_coach()) with check (public.is_coach());
create policy entries_self_ins on public.entries for insert to authenticated
  with check (slug = public.my_slug() and kind in ('velo','speed','power','cmj','arm'));
create policy entries_self_upd on public.entries for update to authenticated
  using (slug = public.my_slug() and kind in ('velo','speed','power','cmj','arm'))
  with check (slug = public.my_slug() and kind in ('velo','speed','power','cmj','arm'));
create policy entries_self_del on public.entries for delete to authenticated
  using (slug = public.my_slug() and kind in ('velo','speed','power','cmj','arm'));

-- boosts and penalties
create policy boosts_read    on public.boosts for select to authenticated using (public.is_member());
create policy boosts_coach   on public.boosts for all    to authenticated using (public.is_coach()) with check (public.is_coach());

-- private info: the athlete and coaches only
create policy private_read   on public.private_info for select to authenticated using (public.is_coach() or slug = public.my_slug());
create policy private_ins    on public.private_info for insert to authenticated with check (public.is_coach() or slug = public.my_slug());
create policy private_upd    on public.private_info for update to authenticated using (public.is_coach() or slug = public.my_slug()) with check (public.is_coach() or slug = public.my_slug());
create policy private_del    on public.private_info for delete to authenticated using (public.is_coach());

-- eye training
create policy eyed_read      on public.eye_drills for select to authenticated using (public.is_member());
create policy eyed_coach     on public.eye_drills for all    to authenticated using (public.is_coach()) with check (public.is_coach());
create policy eyep_read      on public.eye_progress for select to authenticated using (public.is_member());
create policy eyep_ins       on public.eye_progress for insert to authenticated with check (user_id = auth.uid() and public.is_member());
create policy eyep_upd       on public.eye_progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy eyep_del       on public.eye_progress for delete to authenticated using (user_id = auth.uid() or public.is_coach());

-- protocols
create policy proto_read     on public.protocols for select to authenticated using (public.is_member());
create policy proto_coach    on public.protocols for all    to authenticated using (public.is_coach()) with check (public.is_coach());
