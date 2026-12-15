-- Simpan instruksi lama ketika pemilik mengubah metode setelah checkout.
alter table private.payments add column instructions jsonb not null default '{}'
  check (jsonb_typeof(instructions) = 'object');

create function private.require(ok boolean, message text default 'Periksa kembali data yang dikirim.')
returns void language plpgsql immutable set search_path = '' as $$
begin
  if ok is not true then raise exception '%', message; end if;
end
$$;

create function private.fields(p jsonb, allowed text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  perform private.require(jsonb_typeof(p) = 'object' and p - string_to_array(allowed, ' ') = '{}');
end
$$;

create function private.admin(actor uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from private.admins where user_id = actor and active for share;
  if not found then raise insufficient_privilege; end if;
end
$$;

create function private.open_at(s private.store_settings, at_time timestamptz)
returns boolean language sql stable set search_path = '' as $$
  select s.mode = 'open' or (s.mode = 'scheduled'
    and (at_time at time zone s.timezone)::time >= s.opens_at
    and (at_time at time zone s.timezone)::time < s.closes_at)
$$;

create function private.distance(lat1 numeric,lng1 numeric,lat2 numeric,lng2 numeric)
returns float8 language sql immutable strict set search_path = '' as $$
  select 12742000 * asin(sqrt(least(1,
    sin(radians(lat2-lat1)/2)^2 + cos(radians(lat1))*cos(radians(lat2))*sin(radians(lng2-lng1)/2)^2)))
$$;

create function private.rate(m float8) returns bigint
language sql stable set search_path = '' as $$
  select fee from private.delivery_rates where min_m <= m and
    (m < max_m or (m = max_m and max_m = (select max(max_m) from private.delivery_rates)))
$$;

create function private.delivery(s private.store_settings, p jsonb, qty bigint)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  lat numeric(9,6) := (p->>'lat')::numeric;
  lng numeric(9,6) := (p->>'lng')::numeric;
  meters float8;
  fee bigint;
begin
  perform private.require(s.delivery_enabled and s.lat is not null, 'Pengantaran tidak tersedia.');
  perform private.require(qty >= s.min_food_qty, 'Jumlah makanan belum mencapai minimum pengantaran.');
  perform private.require(jsonb_typeof(p->'lat')='number' and jsonb_typeof(p->'lng')='number'
    and (p->>'lat')::numeric between -90 and 90 and (p->>'lng')::numeric between -180 and 180,
    'Periksa titik pengantaran.');
  meters := private.distance(s.lat,s.lng,lat,lng);
  fee := private.rate(meters);
  perform private.require(fee is not null, 'Titik pengantaran di luar jangkauan.');
  return jsonb_build_object('lat',lat,'lng',lng,'distance_m',meters,'delivery_fee',fee::text);
end
$$;

create function api.quote_delivery(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s private.store_settings;
  line jsonb;
  food bigint := 0;
  kind text;
begin
  perform private.fields(p,'lat lng items');
  select * into strict s from private.store_settings for share;
  for line in select value from jsonb_array_elements(p->'items') loop
    perform private.fields(line,'product_id qty');
    select pr.kind into kind from private.products pr
      where id = (line->>'product_id')::uuid and available;
    perform private.require(found and (line->>'qty')::int > 0, 'Periksa produk atau jumlah.');
    if kind = 'food' then food := food + (line->>'qty')::int; end if;
  end loop;
  return private.delivery(s,p,food);
end
$$;

create function private.badges(today date) returns uuid[]
language sql stable set search_path = '' as $$
  select array(
    select i.product_id from private.orders o join private.payments pay on pay.order_id=o.id
      join private.order_items i on i.order_id=o.id join private.products pr on pr.id=i.product_id
    where o.status='completed' and pay.status='paid' and i.kind='food'
      and o.completed_at >= (today-29)::timestamp at time zone 'Asia/Jakarta'
      and o.completed_at < (today+1)::timestamp at time zone 'Asia/Jakarta'
    group by i.product_id,pr.code order by sum(i.qty) desc,pr.code limit 3)
$$;

create function api.get_catalog(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s private.store_settings;
  hot uuid[] := private.badges((now() at time zone 'Asia/Jakarta')::date);
begin
  perform private.fields(p,'');
  select * into strict s from private.store_settings;
  return jsonb_build_object(
    'store', (to_jsonb(s)-'mode') || jsonb_build_object('open',private.open_at(s,now()),
      'paper_bowl_fee',s.paper_bowl_fee::text),
    'categories',(select coalesce(jsonb_agg(c order by sort_order,name),'[]') from private.categories c),
    'products',(select coalesce(jsonb_agg(to_jsonb(pr) || jsonb_build_object(
      'price',pr.price::text,'bestseller',pr.id=any(hot),
      'options',(select coalesce(jsonb_agg(to_jsonb(opt) || jsonb_build_object(
        'default_selected',po.default_selected) order by opt.name),'[]')
        from private.product_options po join private.options opt on po.option_id=opt.id
        where po.product_id=pr.id)) order by pr.code),'[]')
      from private.products pr where archived_at is null),
    'rates',(select jsonb_agg(to_jsonb(r)||jsonb_build_object('fee',fee::text) order by min_m)
      from private.delivery_rates r),
    'methods',(select coalesce(jsonb_agg(method order by method),'[]') from private.payment_methods where enabled)
  );
end
$$;


revoke execute on all functions in schema private, api from public, anon, authenticated, service_role;
grant execute on function private.is_active_admin() to authenticated;
grant execute on all functions in schema api to service_role;
