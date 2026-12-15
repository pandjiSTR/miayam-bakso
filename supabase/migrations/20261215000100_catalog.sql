create schema private;
create schema api;
revoke all on schema private, api from public, anon, authenticated, service_role;
-- Cabut EXECUTE secara eksplisit di setiap migrasi sebelum memberikan USAGE.
-- Pertahankan hak bawaan peran migrasi untuk skema milik layanan lain.

create table private.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  kind text not null check (kind in ('food','drink')),
  sort_order int not null,
  unique (id, kind)
);

-- FK gabungan menjaga aturan makanan juga saat kategori diganti bersamaan.
create table private.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null,
  kind text not null,
  code text not null unique check (code <> '' and code = btrim(code)),
  name text not null check (btrim(name) <> ''),
  description text,
  price bigint not null check (price > 0),
  photo_path text,
  available boolean not null default true,
  archived_at timestamptz,
  updated_at timestamptz not null default now(),
  noodle_choice_required boolean not null default false,
  foreign key (category_id, kind) references private.categories (id, kind),
  unique (id, kind),
  check (archived_at is null or not available),
  check (kind = 'food' or not noodle_choice_required)
);
create index products_category_available on private.products (category_id, available);

create table private.options (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  group_name text not null check (group_name in ('noodle','garnish'))
);

create table private.product_options (
  product_id uuid not null,
  option_id uuid not null references private.options,
  default_selected boolean not null default false,
  kind text generated always as ('food'::text) stored,
  primary key (product_id, option_id),
  foreign key (product_id, kind) references private.products (id, kind)
);
create index product_options_option on private.product_options (option_id);

create table private.admins (
  user_id uuid primary key references auth.users,
  active boolean not null default false
);
create unique index admins_single_owner on private.admins (active) where active;

create table private.store_settings (
  id smallint primary key check (id = 1),
  name text not null check (btrim(name) <> ''),
  logo_path text,
  whatsapp text,
  address text,
  lat numeric(9,6) check (lat between -90 and 90),
  lng numeric(9,6) check (lng between -180 and 180),
  timezone text not null default 'Asia/Jakarta' check (timezone = 'Asia/Jakarta'),
  opens_at time not null,
  closes_at time not null,
  mode text not null check (mode in ('scheduled','open','closed')),
  eta_minutes int check (eta_minutes > 0),
  delivery_enabled boolean not null default false,
  min_food_qty int not null check (min_food_qty > 0),
  paper_bowl_fee bigint not null check (paper_bowl_fee >= 0),
  updated_at timestamptz not null default now(),
  check (opens_at < closes_at),
  check ((lat is null) = (lng is null)),
  check (not delivery_enabled or lat is not null)
);

create table private.delivery_rates (
  min_m int primary key check (min_m >= 0),
  max_m int not null check (max_m > min_m),
  fee bigint not null check (fee >= 0)
);

create table private.payment_methods (
  method text primary key check (method in ('qris','transfer','cash')),
  enabled boolean not null default false,
  qr_path text check (btrim(qr_path) <> ''),
  bank_name text check (btrim(bank_name) <> ''),
  account_name text check (btrim(account_name) <> ''),
  account_number text check (btrim(account_number) <> ''),
  check (method = 'qris' or qr_path is null),
  check (method = 'transfer' or num_nonnulls(bank_name, account_name, account_number) = 0),
  check (not enabled or method <> 'qris' or qr_path is not null),
  check (not enabled or method <> 'transfer' or num_nonnulls(bank_name, account_name, account_number) = 3)
);

create function private.reject_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Perubahan pada % ini tidak diizinkan.', tg_table_name using errcode = '23514';
end
$$;
create trigger fixed_code before update of code on private.products
  for each row when (old.code is distinct from new.code) execute function private.reject_change();
create trigger keep_settings before delete on private.store_settings
  for each row execute function private.reject_change();

create function private.lock_store() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform 1 from private.store_settings where id = 1 for update;
  if not found then
    raise exception 'Pengaturan toko belum tersedia.' using errcode = '23514';
  end if;
  return null;
end
$$;
create trigger lock_rates before insert or update or delete on private.delivery_rates
  for each statement execute function private.lock_store();

create function private.check_rates() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select from private.delivery_rates where min_m = 0) or exists (
    select from (
      select min_m, lag(max_m, 1, 0) over (order by min_m) as previous_end
      from private.delivery_rates
    ) r where min_m <> previous_end
  ) then
    raise exception 'Tarif wajib berurutan dari nol tanpa celah atau tumpang tindih.' using errcode = '23514';
  end if;
  return null;
end
$$;
create constraint trigger check_rates after insert or update or delete on private.delivery_rates
  deferrable initially deferred for each row execute function private.check_rates();

alter table private.categories enable row level security;
alter table private.products enable row level security;
alter table private.options enable row level security;
alter table private.product_options enable row level security;
alter table private.admins enable row level security;
alter table private.store_settings enable row level security;
alter table private.delivery_rates enable row level security;
alter table private.payment_methods enable row level security;
revoke all on all functions in schema private from public, anon, authenticated, service_role;
