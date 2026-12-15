create sequence private.order_number;
create table private.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default nextval('private.order_number')::text,
  channel text not null check (channel in ('web','pos')),
  service text not null check (service in ('dine_in','pickup','delivery')),
  status text not null check (status in ('new','preparing','ready','delivering','completed','cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  customer_name text check (btrim(customer_name) <> ''),
  phone text check (btrim(phone) <> ''),
  address text check (btrim(address) <> ''),
  landmark text,
  lat numeric(9,6) check (lat between -90 and 90),
  lng numeric(9,6) check (lng between -180 and 180),
  distance_m double precision check (distance_m >= 0 and distance_m < 'Infinity'::float8),
  subtotal_produk bigint not null check (subtotal_produk > 0),
  packaging_fee bigint not null check (packaging_fee >= 0),
  delivery_fee bigint not null check (delivery_fee >= 0),
  total bigint not null check (total = subtotal_produk + packaging_fee + delivery_fee),
  token_hash bytea unique check (octet_length(token_hash) = 32),
  idempotency_key uuid not null unique,
  request_hash bytea not null check (octet_length(request_hash) = 32),
  check ((channel = 'web') = (token_hash is not null)),
  check (channel <> 'web' or (customer_name is not null and (service = 'dine_in' or phone is not null))),
  check (channel <> 'pos' or (service <> 'delivery' and status = 'completed')),
  check (status <> 'delivering' or service = 'delivery'),
  check ((status = 'completed') = (completed_at is not null)),
  check (completed_at >= created_at),
  check (service <> 'dine_in' or packaging_fee = 0),
  check (case when service = 'delivery'
    then num_nonnulls(address, lat, lng, distance_m) = 4
    else num_nonnulls(address, landmark, lat, lng, distance_m) = 0 and delivery_fee = 0 end)
);
alter sequence private.order_number owned by private.orders.order_no;
create index orders_queue on private.orders (status, created_at);
create index orders_completed on private.orders (completed_at) where status = 'completed';

create function private.valid_options(items jsonb) returns boolean
language sql immutable strict set search_path = '' as $$
  select case when jsonb_typeof(items) <> 'array' then false else (
    select count(*) = count(distinct (item->>'id')::uuid)
      and coalesce(bool_and(jsonb_typeof(item->'name') = 'string'
        and btrim(item->>'name') <> '' and item ? 'name'), true)
    from jsonb_array_elements(items) item
  ) end
$$;
create table private.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references private.orders,
  product_id uuid not null references private.products,
  product_name text not null check (btrim(product_name) <> ''),
  kind text not null check (kind in ('food','drink')),
  unit_price bigint not null check (unit_price > 0),
  qty int not null check (qty > 0),
  noodle_choice text check (noodle_choice in ('with','without')),
  selected_options jsonb not null default '[]' check (private.valid_options(selected_options)),
  note text,
  packaging text not null check (packaging in ('none','plastic','paper_bowl')),
  packaging_unit_fee bigint not null check (packaging_unit_fee >= 0),
  check (packaging = 'paper_bowl' or packaging_unit_fee = 0),
  check (kind = 'food' or (noodle_choice is null and selected_options = '[]'
    and note is null and packaging = 'none'))
);
create index order_items_order_product on private.order_items (order_id, product_id);
create index order_items_product on private.order_items (product_id);

create table private.payments (
  order_id uuid primary key references private.orders,
  method text not null references private.payment_methods,
  status text not null check (status in ('unpaid','pending_review','paid','refund_due','refunded')),
  amount bigint not null check (amount > 0),
  cash_received bigint check (cash_received >= amount),
  verified_at timestamptz,
  refunded_at timestamptz,
  check ((status in ('paid','refund_due','refunded')) = (verified_at is not null)),
  check ((status = 'refunded') = (refunded_at is not null)),
  check (refunded_at >= verified_at),
  check (method <> 'cash' or status <> 'pending_review'),
  check ((method = 'cash' and verified_at is not null) = (cash_received is not null))
);
create index payments_method on private.payments (method);

create table private.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references private.orders,
  actor text not null check (actor in ('guest','admin','system')),
  admin_id uuid references private.admins,
  event_type text not null check (btrim(event_type) <> ''),
  old_value text,
  new_value text not null check (btrim(new_value) <> ''),
  reason text,
  created_at timestamptz not null default now(),
  check ((actor = 'admin') = (admin_id is not null)),
  check (new_value <> 'cancelled' or nullif(btrim(reason), '') is not null)
);
create index order_events_history on private.order_events (order_id, created_at);
create index order_events_admin on private.order_events (admin_id) where admin_id is not null;

create trigger immutable_events before update or delete on private.order_events
  for each row execute function private.reject_change();
create trigger immutable_items before update or delete on private.order_items
  for each row execute function private.reject_change();
create trigger keep_payment before delete or update of order_id on private.payments
  for each row execute function private.reject_change();

alter table private.orders enable row level security;
alter table private.order_items enable row level security;
alter table private.payments enable row level security;
alter table private.order_events enable row level security;
revoke all on function private.valid_options(jsonb) from public, anon, authenticated, service_role;
