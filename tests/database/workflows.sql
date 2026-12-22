\echo F5 | Akses, status, POS, laporan multi-item dan tengah malam WIB
create function pg_temp.owner() returns uuid language sql as $$
  select user_id from private.admins where active
$$;
create function pg_temp.step(previous text,desired text) returns jsonb language sql as $$
  select api.set_order_status(jsonb_build_object('order_id',id,'expected',previous,'status',desired),pg_temp.owner())
    from private.orders where channel='web'
$$;
create function pg_temp.receive(amount bigint) returns jsonb language sql as $$
  select api.set_payment_status(jsonb_build_object('order_id',id,'expected','unpaid',
    'status','paid','cash_received',amount),pg_temp.owner()) from private.orders where channel='web'
$$;
select pg_temp.reject($q$select api.get_guest_order('{}',repeat('cd',32))$q$,'42501');
select pg_temp.reject($q$select api.report_payment('{}',repeat('ab',32))$q$,'P0001');
select pg_temp.reject($q$select api.list_orders('{}',gen_random_uuid())$q$,'42501');
select pg_temp.reject($q$select pg_temp.step('new','completed')$q$,'P0001');
do $$
begin
  assert (api.get_sales_summary('{}',pg_temp.owner())->>'transactions')::int=0;
  assert jsonb_array_length(api.list_orders('{"search":"contoh"}',pg_temp.owner()))=1;
  assert pg_temp.step('new','preparing')->>'status'='preparing';
  assert pg_temp.step('preparing','ready')->>'status'='ready';
  assert pg_temp.step('ready','delivering')->>'status'='delivering';
  assert pg_temp.step('delivering','ready')->>'status'='ready';
  assert pg_temp.step('ready','preparing')->>'status'='preparing';
  assert pg_temp.step('preparing','new')->>'status'='new';
  assert pg_temp.step('new','preparing')->>'status'='preparing';
  assert pg_temp.step('preparing','ready')->>'status'='ready';
  assert pg_temp.step('ready','delivering')->>'status'='delivering';
end
$$;
select pg_temp.reject($q$select pg_temp.step('delivering','completed')$q$,'P0001');
select pg_temp.reject($q$select pg_temp.receive(50000)$q$,'P0001');
update private.store_settings set mode='closed';
create temporary table pos as select jsonb_build_object('idempotency_key',gen_random_uuid(),
  'service','pickup','items',jsonb_build_array(pg_temp.item('BK01','plastic',2)),
  'method','cash','cash_received','50000','total','32000','delivery_fee','0') p;
select pg_temp.reject($q$select api.create_pos_sale(p || '{"cash_received":"20000"}',pg_temp.owner()) from pos$q$,'P0001');
do $$
declare
  body jsonb := (select p from pos);
  owner_id uuid := pg_temp.owner();
  result jsonb;
  report jsonb;
begin
  assert pg_temp.receive(60000)->>'change'='3500';
  assert pg_temp.step('delivering','completed')->>'status'='completed';
  result := api.create_pos_sale(body,owner_id);
  assert result->>'change'='18000' and result->>'status'='completed' and result->>'payment_status'='paid';
  assert result=api.create_pos_sale(body,owner_id);
  assert api.get_admin_order(jsonb_build_object('order_no',result->>'order_no'),owner_id)->>'id'=result->>'id';
  assert api.save_settings('{"action":"cash"}',owner_id) @> '{"web":1,"pos":1,"sales":"80500","shipping":"8000","total":"88500","web_total":"56500","pos_total":"32000"}';
  report := api.get_sales_summary('{}',owner_id);
  assert report->>'revenue'='80500' and report->>'delivery_fee'='8000' and report->>'average'='40250'
    and report->>'transactions'='2' and report->>'food_qty'='4' and report#>>'{methods,cash}'='2';
  assert jsonb_array_length(report->'products')=4;
  assert (select sum((v->>'revenue')::bigint) from jsonb_array_elements(report->'hourly') v)=80500;
  assert cardinality(private.badges((now() at time zone 'Asia/Jakarta')::date))=3;
  assert not exists(select from private.products where kind='drink'
    and id=any(private.badges((now() at time zone 'Asia/Jakarta')::date)));
end
$$;
select pg_temp.reject($q$select pg_temp.step('delivering','completed')$q$,'P0001');
\echo F8 | Seri empat makanan, minuman terlaris dan filter laporan
savepoint ranking;
do $$
declare
  ids uuid[];
  today date := (now() at time zone 'Asia/Jakarta')::date;
  body jsonb;
begin
  select jsonb_build_object(
    'idempotency_key',gen_random_uuid(),'service','dine_in','method','cash',
    'total',sum(p.price*q)::text,'cash_received',sum(p.price*q)::text,'delivery_fee','0',
    'items',jsonb_agg(pg_temp.item(p.code,'none',q))
  ) into body
  from (values ('BK02',3),('MA01',3),('MA02',3),('MA04',3),('MN01',15)) as v(code,q)
  join private.products p using(code);
  perform api.create_pos_sale(body,pg_temp.owner());
  select array_agg(id order by code) into ids from private.products where code in ('BK02','MA01','MA02');
  assert private.badges(today)=ids;
  perform api.get_sales_summary(jsonb_build_object('from',today-1,'to',today-1),pg_temp.owner());
  assert private.badges(today)=ids;
  assert (select count(*) from jsonb_array_elements(api.get_catalog('{}')->'products') pr
          where (pr->>'bestseller')::boolean and (pr->>'id')::uuid=any(ids))=3;
end
$$;
rollback to ranking;
update private.orders set created_at='2025-01-04 23:50+07',completed_at='2025-01-05 00:00+07' where channel='web';
do $$
declare report jsonb;
begin
  assert api.get_sales_summary('{"from":"2025-01-04","to":"2025-01-04"}',pg_temp.owner())->>'revenue'='0';
  report := api.get_sales_summary('{"from":"2025-01-05","to":"2025-01-05"}',pg_temp.owner());
  assert report->>'revenue'='48500' and report->>'food_qty'='2' and report->>'delivery_fee'='8000';
  assert report->'hourly'='[{"hour":0,"revenue":"48500"}]'::jsonb;
  assert api.get_sales_summary('{"from":"2025-01-04","to":"2025-01-05"}',pg_temp.owner())->'hourly'='[]'::jsonb;
  assert cardinality(private.badges('2025-02-03'))=2 and cardinality(private.badges('2025-02-04'))=0;
end
$$;
set constraints all immediate;
set constraints all deferred;
\echo F5 | Konfigurasi, harga tersimpan, digital, pembatalan dan pengembalian
select pg_temp.reject($q$select api.save_settings('{"action":"shipping","min_food_qty":3,"paper_bowl_fee":2000,
  "rates":[{"min_m":0,"max_m":1000,"fee":10},{"min_m":999,"max_m":2000,"fee":10}]}',pg_temp.owner())$q$,'P0001');
do $$
declare
  a uuid := pg_temp.owner();
  body jsonb := (select p from cart) || '{"method":"transfer"}';
  token text := repeat('ee',32);
  saved jsonb;
  target jsonb;
  pr uuid;
  attachment jsonb := jsonb_build_object('id',gen_random_uuid(),'photo',
    encode(decode('ffd8ff'||repeat('00',100)||'ffd9','hex'),'base64'));
begin
  assert private.rate(1500)=8000 and (select paper_bowl_fee=1500 from private.store_settings);
  perform api.save_settings('{"action":"operations","mode":"open","delivery_enabled":true}',a);
  perform api.save_settings('{"action":"payment","method":"transfer","enabled":true,"bank_name":"Demo",
    "account_name":"Simulasi","account_number":"0001"}',a);
  saved := api.create_order(body,token);
  target := jsonb_build_object('order_id',saved->>'id');
  perform api.save_settings('{"action":"payment","method":"transfer","enabled":false}',a);
  assert api.get_guest_order('{}',token)#>>'{instructions,account_number}'='0001';
  begin
    perform api.report_payment(attachment||'{"photo":"AAAA"}',token);
    assert false;
  exception when check_violation then null; end;
  assert api.get_guest_order('{}',token)->>'payment_status'='unpaid';
  perform api.report_payment(attachment,token);
  perform api.report_payment(attachment,token);
  assert api.get_guest_order('{}',token)->>'payment_status'='pending_review';
  assert jsonb_array_length(api.get_admin_order(target,a)->'messages')=1;
  assert api.get_admin_order(target,a)#>>'{messages,0,kind}'='proof';
  assert decode(api.admin_message(target||jsonb_build_object('kind','image','id',attachment->>'id'),a)->>'photo','base64')
    = decode(attachment->>'photo','base64');
  assert jsonb_array_length(api.list_orders('{"review":true}',a))=1;
  begin
    perform api.set_order_status(target||'{"expected":"new","status":"preparing"}',a);
    assert false;
  exception when raise_exception then null; end;
  perform api.set_payment_status(target||'{"expected":"pending_review","status":"unpaid"}',a);
  perform api.report_payment(attachment||jsonb_build_object('id',gen_random_uuid()),token);
  saved := api.set_payment_status(target||'{"expected":"pending_review","status":"paid"}',a);
  assert saved->>'status'='preparing' and saved->>'payment_status'='paid';
  perform api.set_order_status(target||'{"expected":"preparing","status":"ready"}',a);
  saved := api.set_order_status(target||'{"expected":"ready","status":"preparing"}',a);
  assert saved->>'payment_status'='paid';
  saved := api.set_order_status(target||'{"expected":"preparing","status":"cancelled","reason":"Simulasi"}',a);
  assert saved->>'payment_status'='refund_due';
  begin
    perform api.set_payment_status(target||'{"expected":"refund_due","status":"refunded"}',a);
    assert false;
  exception when raise_exception then null; end;
  saved := api.set_payment_status(target||'{"expected":"refund_due","status":"refunded","confirmed":true}',a);
  assert saved->>'payment_status'='refunded';
  assert api.get_sales_summary('{}',a)->>'transactions'='1';
  pr := (api.save_catalog(jsonb_build_object('action','product','category_id',
    (select id from private.categories where kind='drink'),'name','Uji','code','UJI','price','1000',
    'available',true,'noodle_choice_required',false,'options','[]'::jsonb),a)->>'id')::uuid;
  perform api.save_catalog(jsonb_build_object('action','availability','id',pr,'available',false),a);
  perform api.save_catalog(jsonb_build_object('action','archive','id',pr),a);
  assert jsonb_array_length(api.get_catalog('{}')->'products')=9;
end
$$;
set constraints all immediate;
