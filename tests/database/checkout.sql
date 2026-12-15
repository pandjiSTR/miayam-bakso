\echo F5 | Jam WIB, jarak sebelum pembulatan, harga server, pengulangan dan rollback
insert into auth.users (id) values ('50000000-0000-4000-8000-000000000001');
insert into private.admins select id,true from auth.users;
do $$
declare
  s private.store_settings;
  catalog jsonb := api.get_catalog('{}');
begin
  select * into strict s from private.store_settings;
  assert not private.open_at(s,'2026-12-15 11:59+07');
  assert not private.open_at(s,'2026-12-15 11:59:59+07');
  assert private.open_at(s,'2026-12-15 12:00+07');
  assert private.open_at(s,'2026-12-15 19:59+07');
  assert private.open_at(s,'2026-12-15 19:59:59+07');
  assert not private.open_at(s,'2026-12-15 20:00+07');
  assert abs(private.distance(0,0,0,1)-111194.9266)<0.001;
  assert private.rate(999)=5000;
  assert private.rate(999.99)=5000 and private.rate(1000)=8000 and private.rate(1999.99)=8000;
  assert private.rate(2000)=10000 and private.rate(3000)=15000 and private.rate(4000)=15000;
  assert private.rate(4000.001) is null and private.rate(4001) is null;
  assert jsonb_array_length(catalog->'products')=9 and catalog->'methods'='["cash"]';
  assert catalog::text !~ 'account_number|qr_path|token_hash';
end
$$;
update private.store_settings set lat=0,lng=0,delivery_enabled=true,mode='open';
create function pg_temp.item(code text, pack text, units int default 1) returns jsonb
language sql as $$
  select jsonb_build_object('product_id',id,'qty',units,'packaging',pack,'unit_price',price::text,
    'packaging_unit_fee',case when pack='paper_bowl' then '1500' else '0' end,
    'noodle_choice',case when noodle_choice_required then 'without' end)
    from private.products where products.code=$1
$$;
create temporary table cart as select jsonb_build_object(
  'idempotency_key',gen_random_uuid(),'service','delivery','customer_name','Contoh','phone','081000000000',
  'lat',0,'lng',0.015289,'address','Uji','pin_confirmed',true,'delivery_fee','8000','method','cash',
  'total','56500','items',jsonb_build_array(pg_temp.item('MA03','paper_bowl'),
    pg_temp.item('BK03','plastic'),pg_temp.item('MN02','none'))) as p;
create function pg_temp.web(p jsonb) returns jsonb language sql as $$
  select api.create_order(p,repeat('ab',32))
$$;
do $$
declare
  body jsonb := (select p from cart);
  token text := repeat('ab',32);
  q jsonb;
  saved jsonb;
begin
  q := api.quote_delivery(jsonb_build_object('lat',0,'lng',0.015289,'items',
    jsonb_build_array(jsonb_build_object('product_id',body#>>'{items,0,product_id}','qty',2))));
  assert q->>'delivery_fee'='8000' and (q->>'distance_m')::float8 between 1699 and 1701;
  assert pg_temp.web(jsonb_set(body,'{items,0,unit_price}','1'))->>'total'='56500';
  assert pg_temp.web(body || '{"delivery_fee":"0"}')->>'delivery_fee'='8000';
  assert not exists (select from private.orders);
  saved := api.create_order(body,token);
  assert saved->>'total'='56500' and saved->>'status'='new' and saved->>'payment_status'='unpaid';
  assert not saved ?| array['token_hash','request_hash','idempotency_key'];
  update private.products set price=19000 where code='MA03';
  update private.store_settings set mode='closed';
  assert pg_temp.web(body)=saved;
  assert (select count(*)=1 from private.orders);
end
$$;
set constraints all immediate;
set constraints all deferred;
select pg_temp.reject($q$select api.create_order(p,repeat('cd',32)) from cart$q$,'42501');
select pg_temp.reject($q$select pg_temp.web(p || '{"customer_name":"Lain"}') from cart$q$,'42501');
select pg_temp.reject($q$select pg_temp.web(p || jsonb_build_object('idempotency_key',gen_random_uuid())) from cart$q$,'P0001');
update private.store_settings set mode='open';
update private.products set price=17000 where code='MA03';
update cart set p=p || jsonb_build_object('idempotency_key',gen_random_uuid());
select pg_temp.reject($q$select api.create_order(p || '{"lat":91}',repeat('cd',32)) from cart$q$,'P0001');
select pg_temp.reject($q$select api.create_order(p #- '{items,1}',repeat('cd',32)) from cart$q$,'P0001');
select pg_temp.reject($q$select api.create_order(jsonb_set(p,'{items,1,noodle_choice}','"with"'),repeat('cd',32)) from cart$q$);
update private.products set available=false where code='MA03';
select pg_temp.reject($q$select api.create_order(p,repeat('cd',32)) from cart$q$,'P0001');
update private.products set available=true where code='MA03';
do $$
begin
  assert (select count(*)=1 from private.orders);
  assert (select count(*)=3 from private.order_items);
  assert (select count(*)=1 from private.payments);
  assert (select count(*)=1 from private.order_events);
end
$$;
