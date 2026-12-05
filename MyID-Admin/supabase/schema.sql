-- MyID Admin: esquema inicial para Supabase (PostgreSQL).
-- Ejecutar en SQL Editor de un proyecto Supabase nuevo.
create extension if not exists pgcrypto;

create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'admin' check (role in ('admin','supervisor')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  email text not null unique check (email = lower(email)),
  username text not null unique check (username ~ '^[A-Za-z0-9_.-]{3,40}$'),
  status text not null default 'active' check (status in ('active','restricted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_active_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_profiles
    where id = auth.uid() and active = true and role = 'admin'
  );
$$;

alter table public.admin_profiles enable row level security;
alter table public.employees enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists "admins read own profile" on public.admin_profiles;
create policy "admins read own profile" on public.admin_profiles
for select to authenticated using (id = auth.uid() or public.is_active_admin());

drop policy if exists "admins manage employees" on public.employees;
create policy "admins manage employees" on public.employees
for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

drop policy if exists "admins read audit" on public.audit_events;
create policy "admins read audit" on public.audit_events
for select to authenticated using (public.is_active_admin());

drop policy if exists "admins insert audit" on public.audit_events;
create policy "admins insert audit" on public.audit_events
for insert to authenticated with check (public.is_active_admin() and actor_id = auth.uid());

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists employees_touch_updated_at on public.employees;
create trigger employees_touch_updated_at before update on public.employees
for each row execute function public.touch_updated_at();

-- Alta inicial del primer administrador:
-- 1. Crear la cuenta desde Authentication > Users (o registrarla de forma controlada).
-- 2. Copiar su UUID y ejecutar el INSERT de abajo sustituyendo UUID y nombre.
-- No habilites registros públicos de administradores.
-- insert into public.admin_profiles (id, display_name, role, active)
-- values ('UUID-DE-AUTH-USERS', 'Administrador principal', 'admin', true);
