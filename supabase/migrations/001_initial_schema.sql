-- Rijal al-Fajr: Initial Postgres Schema for Supabase
-- Supports multi-profile household accounts, multi-group auto-updates,
-- offline-first prayer log upserts, and city aggregate leaderboards.

create extension if not exists "pgcrypto";

create table if not exists public.accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  city_name text not null,
  lat double precision not null,
  lng double precision not null,
  timezone text not null default 'Asia/Kolkata',
  asr_school text not null default 'hanafi' check (asr_school in ('hanafi', 'standard')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  name text not null,
  avatar_color text not null default '#10b981',
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  target_period text not null check (target_period in ('weekly', 'monthly', 'yearly')),
  prayer_scope text not null default 'fajr_only' check (prayer_scope in ('fajr_only', 'all_5')),
  target_count integer not null default 7,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create table if not exists public.prayer_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  prayer_date date not null,
  prayer_name text not null check (prayer_name in ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha')),
  status text not null check (status in ('prayed', 'missed')),
  logged_at timestamptz not null default now(),
  unique (profile_id, prayer_date, prayer_name)
);

create index if not exists idx_prayer_logs_profile_date
  on public.prayer_logs (profile_id, prayer_date desc);

-- Row Level Security
alter table public.accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.prayer_logs enable row level security;

create policy "Users manage own account"
  on public.accounts for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users manage own household profiles"
  on public.profiles for all
  using (account_id = auth.uid())
  with check (account_id = auth.uid());

create policy "Authenticated users can read groups"
  on public.groups for select
  using (auth.role() = 'authenticated');

create policy "Users create groups via own profile"
  on public.groups for insert
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = created_by and p.account_id = auth.uid()
    )
  );

create policy "Members can view group membership"
  on public.group_members for select
  using (auth.role() = 'authenticated');

create policy "Users join groups with own profiles"
  on public.group_members for insert
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.account_id = auth.uid()
    )
  );

create policy "Users manage prayer logs for own profiles"
  on public.prayer_logs for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.account_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.account_id = auth.uid()
    )
  );

-- RPC: Group Leaderboard (auto-aggregates all members' single-tap prayer_logs)
create or replace function public.get_group_leaderboard(p_group_id uuid)
returns table (
  profile_id uuid,
  profile_name text,
  avatar_color text,
  prayed_count bigint,
  target_count integer
)
language sql
security definer
as $$
  with grp as (
    select id, target_period, prayer_scope, target_count
    from public.groups
    where id = p_group_id
  ),
  bounds as (
    select
      case target_period
        when 'weekly' then date_trunc('week', current_date)::date
        when 'monthly' then date_trunc('month', current_date)::date
        else date_trunc('year', current_date)::date
      end as start_date,
      prayer_scope,
      target_count
    from grp
  )
  select
    p.id as profile_id,
    p.name as profile_name,
    p.avatar_color,
    count(pl.id) filter (
      where pl.status = 'prayed'
        and pl.prayer_date >= (select start_date from bounds)
        and (
          (select prayer_scope from bounds) = 'all_5'
          or pl.prayer_name = 'fajr'
        )
    ) as prayed_count,
    (select target_count from bounds) as target_count
  from public.group_members gm
  join public.profiles p on p.id = gm.profile_id
  left join public.prayer_logs pl on pl.profile_id = p.id
  where gm.group_id = p_group_id
  group by p.id, p.name, p.avatar_color
  order by prayed_count desc, p.name asc;
$$;

-- RPC: City / Area Aggregate Board (privacy-safe community totals)
create or replace function public.get_city_leaderboard()
returns table (
  city_name text,
  total_prayed bigint,
  fajr_prayed bigint,
  active_profiles bigint
)
language sql
security definer
as $$
  select
    a.city_name,
    count(pl.id) filter (where pl.status = 'prayed') as total_prayed,
    count(pl.id) filter (where pl.status = 'prayed' and pl.prayer_name = 'fajr') as fajr_prayed,
    count(distinct p.id) as active_profiles
  from public.accounts a
  join public.profiles p on p.account_id = a.id
  left join public.prayer_logs pl on pl.profile_id = p.id
    and pl.prayer_date >= current_date - interval '30 days'
  group by a.city_name
  order by fajr_prayed desc, total_prayed desc
  limit 20;
$$;
