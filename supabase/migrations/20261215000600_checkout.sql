create function private.receipt(target uuid, full_detail boolean default false)
returns jsonb language sql stable set search_path = '' as $$
  select (to_jsonb(o) - array['token_hash','request_hash','idempotency_key']) ||
    jsonb_build_object('subtotal_produk',o.subtotal_produk::text,'packaging_fee',o.packaging_fee::text,
      'delivery_fee',o.delivery_fee::text,'total',o.total::text,'method',pay.method,
      'payment_status',pay.status,'instructions',pay.instructions,
      'cash_received',pay.cash_received::text,'change',(pay.cash_received-pay.amount)::text,
      'items',(select jsonb_agg(to_jsonb(i)||jsonb_build_object('unit_price',i.unit_price::text,
        'packaging_unit_fee',i.packaging_unit_fee::text) order by i.id)
        from private.order_items i where i.order_id=o.id)) ||
    case when full_detail then jsonb_build_object('events',(select jsonb_agg(e order by e.created_at,e.id)
      from private.order_events e where e.order_id=o.id)) else '{}'::jsonb end
  from private.orders o join private.payments pay on pay.order_id=o.id where o.id=target
$$;

create function private.replay(o private.orders, fingerprint bytea, token bytea, actor uuid)
returns jsonb language plpgsql set search_path = '' as $$
begin
  if o.id is null or fingerprint is distinct from o.request_hash
    or token is distinct from o.token_hash or (o.channel='pos') <> (actor is not null)
    or (actor is not null and not exists (
      select from private.order_events where order_id=o.id and admin_id=replay.actor
        and event_type='order_status' and old_value is null and new_value='completed'
    )) then
    raise insufficient_privilege;
  end if;
  return private.receipt(o.id);
end
$$;

create function private.checkout(p jsonb, token bytea, actor uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  pos boolean := actor is not null;
  request_id uuid := (p->>'idempotency_key')::uuid;
  fingerprint bytea;
  s private.store_settings;
  method private.payment_methods;
  sale private.orders;
  product private.products;
  line jsonb;
  items jsonb := '[]';
  options jsonb;
  quote jsonb := '{}';
  service text := p->>'service';
  customer text := nullif(btrim(p->>'customer_name'),'');
  phone text := nullif(btrim(p->>'phone'),'');
  qty int;
  food bigint := 0;
  goods bigint := 0;
  fee bigint;
  packing bigint := 0;
  shipping bigint := 0;
  total bigint;
  cash bigint;
  changed boolean := false;
  instructions jsonb := '{}';
  stamp timestamptz;
begin
  perform private.fields(p,'idempotency_key service items customer_name phone method total delivery_fee ' ||
    case when pos then 'cash_received confirmed' else 'address landmark lat lng pin_confirmed' end);
  perform private.require(request_id is not null and (pos or octet_length(token)=32)
    and jsonb_typeof(p->'items')='array' and jsonb_array_length(p->'items') > 0);
  -- JSONB stabil terhadap urutan kunci. Urutkan opsi sebagai himpunan per baris.
  for line in select value from jsonb_array_elements(p->'items') loop
    perform private.fields(line,'product_id qty packaging note option_ids noodle_choice unit_price packaging_unit_fee');
    select coalesce(jsonb_agg(value order by value),'[]') into options
      from jsonb_array_elements(coalesce(line->'option_ids','[]'));
    items := items || jsonb_build_array(line || jsonb_build_object('option_ids',options));
  end loop;
  fingerprint := sha256(convert_to((p || jsonb_build_object('items',items))::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(request_id::text,0));
  select * into sale from private.orders where idempotency_key=request_id;
  if found then return private.replay(sale,fingerprint,token,actor); end if;

  select * into strict s from private.store_settings for share;
  perform private.require(pos or private.open_at(s,clock_timestamp()), 'Toko sedang tutup.');
  perform private.require(service in ('pickup','dine_in') or (not pos and service='delivery'));
  perform private.require((pos or (customer is not null and (service='dine_in' or phone is not null)))
    and (phone is null or phone ~ '^(08|628|[+]628)[0-9]{7,12}$')
    and (customer is null or jsonb_typeof(p->'customer_name')='string')
    and (phone is null or jsonb_typeof(p->'phone')='string'), 'Periksa nama dan WhatsApp.');
  if service='delivery' then
    perform private.require(p->'pin_confirmed'='true' and jsonb_typeof(p->'address')='string'
      and btrim(p->>'address') <> '', 'Periksa alamat dan konfirmasi pin.');
  else
    perform private.require(not (p ?| array['address','landmark','lat','lng','pin_confirmed']));
  end if;
  select * into method from private.payment_methods where payment_methods.method=p->>'method' for share;
  perform private.require(method.enabled, 'Metode pembayaran tidak tersedia.');
  if method.method='qris' then
    instructions := jsonb_build_object('qr_path',method.qr_path);
  elsif method.method='transfer' then
    instructions := to_jsonb(method)-array['method','enabled','qr_path'];
  end if;

  perform 1 from private.products pr where pr.id in (
    select (value->>'product_id')::uuid from jsonb_array_elements(items)
  ) order by pr.id for share;
  for line in select value from jsonb_array_elements(items) loop
    select * into product from private.products where id=(line->>'product_id')::uuid;
    perform private.require(product.available and product.archived_at is null,
      'Produk tidak tersedia. Perbarui keranjang.');
    qty := (line->>'qty')::int;
    perform private.require(qty>0 and jsonb_typeof(line->'qty')='number');
    if product.kind='food' then food := food+qty; end if;
    perform private.require(case when service='dine_in' or product.kind='drink'
      then line->>'packaging'='none' else line->>'packaging' in ('plastic','paper_bowl') end,
      'Periksa kemasan.');
    perform private.require((line->>'note' is null or jsonb_typeof(line->'note')='string')
      and (product.kind='food' or line->>'note' is null));
    fee := case when line->>'packaging'='paper_bowl' then s.paper_bowl_fee else 0 end;
    goods := goods + product.price*qty;
    packing := packing + fee*qty;
    changed := changed or (line->>'unit_price') is distinct from product.price::text
      or (line->>'packaging_unit_fee') is distinct from fee::text;
    select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'name',o.name) order by o.id),'[]')
      into options from private.options o join private.product_options po on po.option_id=o.id
      where po.product_id=product.id and o.id in (
        select value::uuid from jsonb_array_elements_text(line->'option_ids'));
    perform private.require(jsonb_array_length(options)=jsonb_array_length(line->'option_ids'),
      'Periksa pilihan isian.');
    quote := jsonb_set(quote,'{items}',coalesce(quote->'items','[]') || jsonb_build_array(
      (line-'option_ids') || jsonb_build_object('product_name',product.name,'kind',product.kind,
        'selected_options',options,'unit_price',product.price::text,'packaging_unit_fee',fee::text)));
  end loop;
  if service='delivery' then
    quote := quote || private.delivery(s,p,food);
    shipping := (quote->>'delivery_fee')::bigint;
  end if;
  total := goods+packing+shipping;
  if changed or (p->>'delivery_fee') is distinct from shipping::text
    or (p->>'total') is distinct from total::text then
    return quote || jsonb_build_object('error','Harga berubah. Periksa dan setujui kembali.',
      'subtotal_produk',goods::text,'packaging_fee',packing::text,'delivery_fee',shipping::text,'total',total::text);
  end if;
  if pos and method.method='cash' then
    cash := (p->>'cash_received')::bigint;
    perform private.require(cash>=total,'Uang diterima belum cukup.');
  elsif pos then
    perform private.require(p->'confirmed'='true' and p->>'cash_received' is null,
      'Konfirmasikan penerimaan dana.');
  end if;
  stamp := clock_timestamp();
  insert into private.orders (channel, service, status, created_at, updated_at, completed_at,
    customer_name,phone,address,landmark,lat,lng,distance_m,subtotal_produk,packaging_fee,delivery_fee,total,
    token_hash,idempotency_key,request_hash)
  values (case when pos then 'pos' else 'web' end, service, case when pos then 'completed' else 'new' end,
    stamp,stamp,case when pos then stamp end,customer,phone,p->>'address',p->>'landmark',
    (quote->>'lat')::numeric,(quote->>'lng')::numeric,(quote->>'distance_m')::float8,
    goods,packing,shipping,total,token,request_id,fingerprint)
  on conflict do nothing returning * into sale;
  if not found then
    select * into sale from private.orders where idempotency_key=request_id;
    return private.replay(sale,fingerprint,token,actor);
  end if;
  -- Pemicu F4 memeriksa snapshot, pilihan mi serta relasi pembayaran sebelum commit.
  insert into private.order_items (order_id,product_id,product_name,kind,unit_price,qty,
    noodle_choice,selected_options,note,packaging,packaging_unit_fee)
    select sale.id,i.product_id,i.product_name,i.kind,i.unit_price,i.qty,i.noodle_choice,
      i.selected_options,i.note,i.packaging,i.packaging_unit_fee
    from jsonb_populate_recordset(null::private.order_items,quote->'items') i;
  insert into private.payments (order_id,method,status,amount,cash_received,verified_at,instructions)
    values (sale.id,method.method,case when pos then 'paid' else 'unpaid' end,total,cash,
      case when pos then stamp end,instructions);
  insert into private.order_events (order_id,actor,admin_id,event_type,new_value,created_at)
    values (sale.id,case when pos then 'admin' else 'guest' end,actor,'order_status',sale.status,stamp);
  return private.receipt(sale.id);
end
$$;

create function api.create_order(p jsonb, proof text) returns jsonb
language sql security definer set search_path = '' as $$
  select private.checkout(p,decode(proof,'hex'),null)
$$;
create function api.create_pos_sale(p jsonb, actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin(actor);
  return private.checkout(p,null,actor);
end
$$;


revoke execute on all functions in schema private, api from public, anon, authenticated, service_role;
grant execute on function private.is_active_admin() to authenticated;
grant execute on all functions in schema api to service_role;
