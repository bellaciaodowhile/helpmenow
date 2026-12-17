-- Schema SQL para Supabase (PostgreSQL) — HelpMeNow
-- Copia y ejecuta este script completo en: Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.users (
  id serial primary key,
  uid text not null unique,
  username text not null unique,
  email text,
  password_hash text,
  role text not null default 'customer',
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.wristbands (
  id serial primary key,
  code text not null unique,
  batch_number integer not null default 1,
  status text not null default 'available',
  color text not null default 'black',
  size text not null default 'standard',
  assigned_user_id integer references public.users(id) on delete set null,
  assigned_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.medical_profiles (
  id serial primary key,
  user_id integer not null unique references public.users(id) on delete cascade,
  full_name text not null default '',
  age integer not null default 0,
  condition_summary text not null default '',
  blood_type text not null default '',
  allergies text not null default '[]',
  medications text not null default '[]',
  calm_protocol text not null default '[]',
  emergency_contact_name text not null default '',
  emergency_contact_relation text not null default '',
  emergency_phone text not null default '',
  is_paused boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id serial primary key,
  user_id integer not null unique references public.users(id) on delete cascade,
  plan_id text not null default 'monthly',
  billing_cycle_months integer not null default 1,
  amount_cents integer not null default 590,
  status text not null default 'pending',
  current_period_start timestamptz,
  current_period_end timestamptz,
  last_paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id serial primary key,
  order_code text not null unique,
  user_id integer references public.users(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  address text not null,
  profile_type text not null default 'senior',
  color text not null default 'black',
  size text not null default 'standard',
  plan_id text not null default 'monthly',
  hardware_price_cents integer not null default 2500,
  plan_price_cents integer not null default 590,
  total_cents integer not null default 3090,
  payment_status text not null default 'pending',
  paid_at timestamptz,
  order_status text not null default 'pending',
  assigned_wristband_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_wristbands_code on public.wristbands(code);
create index if not exists idx_wristbands_assigned_user on public.wristbands(assigned_user_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_subscriptions_user on public.subscriptions(user_id);

-- Seguridad: habilitar RLS en todas las tablas (el servidor Express usa SUPABASE_SERVICE_ROLE_KEY)
alter table public.users enable row level security;
alter table public.wristbands enable row level security;
alter table public.medical_profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.orders enable row level security;
