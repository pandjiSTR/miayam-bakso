-- Nomor pelanggan opsional untuk semua layanan. Pertahankan syarat nama.
do $$
declare
  contact_constraint name;
begin
  select conname into strict contact_constraint from pg_constraint
    where conrelid='private.orders'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%customer_name IS NOT NULL%'
      and pg_get_constraintdef(oid) like '%phone IS NOT NULL%';
  execute format('alter table private.orders drop constraint %I', contact_constraint);
end
$$;
alter table private.orders add constraint web_customer_name
  check (channel <> 'web' or customer_name is not null);

-- Biaya historis per porsi, termasuk dalam agregat kemasan pesanan.
alter table private.order_items add column cutlery_unit_fee bigint not null default 0
  check (cutlery_unit_fee=0 or (cutlery_unit_fee=1000 and kind='food' and packaging<>'none'));

create or replace function private.check_order() returns trigger
security definer
language plpgsql set search_path = '' as $$
declare
  target uuid;
  sale private.orders%rowtype;
  payment private.payments%rowtype;
begin
  if tg_table_name = 'orders' then
    target := new.id;
  else
    target := new.order_id;
  end if;
  select * into strict sale from private.orders where id = target;
  select * into payment from private.payments where order_id = target;
  if not found or payment.amount <> sale.total
    or (sale.status = 'completed' and payment.status <> 'paid')
    or (sale.status in ('preparing','ready','delivering') and payment.method <> 'cash' and payment.status <> 'paid')
    or (payment.status in ('refund_due','refunded') and sale.status <> 'cancelled')
    or (sale.status = 'cancelled' and payment.status = 'paid') then
    raise exception 'Pembayaran tidak sesuai dengan pesanan.' using errcode = '23514';
  end if;

  if not exists (
    select from private.order_events e where e.order_id = target
      and (sale.channel <> 'pos' or e.actor = 'admin')
      and (sale.status <> 'cancelled' or e.new_value = 'cancelled')
  ) then
    raise exception 'Riwayat pesanan belum lengkap.' using errcode = '23514';
  end if;

  if not exists (
    select from private.order_items i where i.order_id = target
    having sum(i.unit_price * i.qty) = sale.subtotal_produk
      and sum((i.packaging_unit_fee + i.cutlery_unit_fee) * i.qty) = sale.packaging_fee
      and bool_and((i.packaging = 'none') = (sale.service = 'dine_in' or i.kind = 'drink'))
  ) then
    raise exception 'Rincian produk atau kemasan tidak sesuai.' using errcode = '23514';
  end if;
  return null;
end
$$;

create or replace function private.checkout(p jsonb, token bytea, actor uuid)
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
  utensils bigint;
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
    perform private.fields(line,'product_id qty packaging cutlery note option_ids noodle_choice unit_price packaging_unit_fee');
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
  perform private.require((pos or customer is not null)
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
    perform private.require(not (line ? 'cutlery') or jsonb_typeof(line->'cutlery')='boolean',
      'Periksa pilihan alat makan.');
    utensils := case when line->'cutlery'='true'::jsonb then 1000 else 0 end;
    perform private.require(utensils=0 or (product.kind='food' and service<>'dine_in'),
      'Alat makan hanya untuk makanan bungkus.');
    goods := goods + product.price*qty;
    packing := packing + (fee+utensils)*qty;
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
        'selected_options',options,'cutlery_unit_fee',utensils,'unit_price',product.price::text,'packaging_unit_fee',fee::text)));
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
    noodle_choice,selected_options,note,packaging,packaging_unit_fee,cutlery_unit_fee)
    select sale.id,i.product_id,i.product_name,i.kind,i.unit_price,i.qty,i.noodle_choice,
      i.selected_options,i.note,i.packaging,i.packaging_unit_fee,i.cutlery_unit_fee
    from jsonb_populate_recordset(null::private.order_items,quote->'items') i;
  insert into private.payments (order_id,method,status,amount,cash_received,verified_at,instructions)
    values (sale.id,method.method,case when pos then 'paid' else 'unpaid' end,total,cash,
      case when pos then stamp end,instructions);
  insert into private.order_events (order_id,actor,admin_id,event_type,new_value,created_at)
    values (sale.id,case when pos then 'admin' else 'guest' end,actor,'order_status',sale.status,stamp);
  return private.receipt(sale.id);
end
$$;

create or replace function private.change_payment(target uuid, actor uuid, expected text, desired text,
  cash bigint, confirmed boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  o private.orders;
  pay private.payments;
  stamp timestamptz;
begin
  select * into o from private.orders where id=target for update;
  select * into pay from private.payments where order_id=target for update;
  perform private.require(pay.status=expected and o.channel='web' and o.status<>'completed',
    'Status berubah. Muat ulang pesanan.');
  if o.status='cancelled' then
    perform private.require(actor is not null and expected='refund_due' and desired='refunded'
      and confirmed,'Konfirmasikan pengembalian manual.');
  elsif actor is null then
    perform private.require(pay.method<>'cash' and expected='unpaid' and desired='pending_review',
      'Pembayaran tidak dapat dilaporkan.');
  elsif pay.method='cash' then
    perform private.require(expected='unpaid' and desired='paid' and cash>=pay.amount,
      'Periksa status dan jumlah tunai.');
  else
    perform private.require(expected='pending_review' and desired in ('paid','unpaid') and cash is null,
      'Periksa status pembayaran digital.');
  end if;
  stamp := clock_timestamp();
  update private.payments set status=desired,
    cash_received=case when desired='paid' then cash else cash_received end,
    verified_at=case when desired='paid' then stamp else verified_at end,
    refunded_at=case when desired='refunded' then stamp else refunded_at end
    where order_id=target;
  insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,created_at)
    values(target,case when actor is null then 'guest' else 'admin' end,actor,
      'payment_status',expected,desired,stamp);
  if desired='paid' and pay.method<>'cash' and o.status='new' then
    update private.orders set status='preparing',updated_at=stamp where id=target;
    insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,created_at)
      values(target,'admin',actor,'order_status','new','preparing',stamp);
  else
    update private.orders set updated_at=stamp where id=target;
  end if;
  return private.receipt(target,actor is not null);
end
$$;

create or replace function api.set_order_status(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  o private.orders;
  pay private.payments;
  desired text := p->>'status';
  reason text := nullif(btrim(p->>'reason'),'');
  stamp timestamptz;
begin
  perform private.admin(actor);
  perform private.fields(p,'order_id expected status reason');
  select * into o from private.orders where id=(p->>'order_id')::uuid for update;
  select * into pay from private.payments where order_id=o.id for update;
  perform private.require(o.status=p->>'expected' and o.status not in ('completed','cancelled'),
    'Status berubah. Muat ulang pesanan.');
  stamp := clock_timestamp();
  if desired='cancelled' then
    perform private.require(reason is not null and jsonb_typeof(p->'reason')='string',
      'Alasan pembatalan wajib diisi.');
    if pay.status in ('paid','pending_review') then
      update private.payments set status=case when pay.status='paid' then 'refund_due' else 'unpaid' end
        where order_id=o.id;
      insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,created_at)
        values(o.id,'admin',actor,'payment_status',pay.status,
          case when pay.status='paid' then 'refund_due' else 'unpaid' end,stamp);
    end if;
  else
    perform private.require(desired in ('new','preparing','ready','delivering','completed') and (
      (o.status='preparing' and desired='new') or
      (o.status='ready' and desired='preparing') or
      (o.status='delivering' and desired='ready') or
      desired=case o.status
      when 'new' then 'preparing' when 'preparing' then 'ready'
      when 'ready' then case when o.service='delivery' then 'delivering' else 'completed' end
      when 'delivering' then 'completed' end),'Urutan status tidak sesuai.');
    perform private.require(pay.status='paid' or (pay.method='cash' and desired<>'completed'),
      'Pembayaran harus lunas.');
  end if;
  update private.orders set status=desired,updated_at=stamp,
    completed_at=case when desired='completed' then stamp end where id=o.id;
  insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,reason,created_at)
    values(o.id,'admin',actor,'order_status',o.status,desired,
      case when desired='cancelled' then reason end,stamp);
  return private.receipt(o.id,true);
end
$$;

-- Hitung semua bintang. Hanya isi sepuluh penilaian terbaru yang dikirim.
create or replace function api.get_reviews(p jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.fields(p,'');
  return (select jsonb_build_object('count',count(*),'average',round(avg(rating),1),
    'distribution',jsonb_build_array(count(*) filter(where rating=1),count(*) filter(where rating=2),
      count(*) filter(where rating=3),count(*) filter(where rating=4),count(*) filter(where rating=5)),
    'recent',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'body',r.body,'rating',r.rating,'reply',r.reply)) order by r.created_at desc,r.id desc),'[]')
      from (select m.id,m.created_at,m.body,m.rating,f.reply from private.order_messages m
        left join private.order_feedback f using(order_id) where m.kind='review'
        order by m.created_at desc,m.id desc limit 10) r))
    from private.order_messages where kind='review');
end
$$;

revoke execute on function private.checkout(jsonb,bytea,uuid), private.check_order(),
  private.change_payment(uuid,uuid,text,text,bigint,boolean) from public,anon,authenticated,service_role;
revoke execute on function api.set_order_status(jsonb,uuid), api.get_reviews(jsonb) from public,anon,authenticated;
grant execute on function api.set_order_status(jsonb,uuid), api.get_reviews(jsonb) to service_role;
