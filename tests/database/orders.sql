\echo Integritas pesanan, pembayaran dan riwayat
insert into auth.users (id) values ('30000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000002'), ('30000000-0000-4000-8000-000000000003');
update auth.users set email = 'pemilik@example.invalid', email_confirmed_at = now()
  where id = '30000000-0000-4000-8000-000000000001';
\ir ../../scripts/link-demo-owner.sql
\ir ../../scripts/link-demo-owner.sql
insert into private.admins values ('30000000-0000-4000-8000-000000000002',false);
select pg_temp.reject($q$update private.admins set active = true where not active$q$, '23505');
select pg_temp.reject($q$insert into private.admins values (gen_random_uuid(),false)$q$, '23503');

insert into private.orders (id,channel,service,status,customer_name,phone,address,lat,lng,distance_m,
  subtotal_produk,packaging_fee,delivery_fee,total,token_hash,idempotency_key,request_hash)
values ('40000000-0000-4000-8000-000000000001','web','delivery','new','Contoh','0000','Alamat uji',0,0,1700,
  47000,1500,8000,56500,sha256('uji'),gen_random_uuid(),sha256('contoh'));
select pg_temp.reject($q$update private.orders set status = 'new'$q$);
insert into private.payments (order_id,method,status,amount) select id,'cash','unpaid',total from private.orders;
select pg_temp.reject($q$update private.orders set status = 'new'$q$);
insert into private.order_events (order_id,actor,event_type,new_value)
  select id,'guest','order_status','new' from private.orders;
select pg_temp.reject($q$update private.orders set status = 'new'$q$);
insert into private.order_items (order_id,product_id,product_name,kind,unit_price,qty,
  noodle_choice,packaging,packaging_unit_fee,selected_options)
select o.id,p.id,p.name,p.kind,p.price,1,i.choice,i.packaging,i.fee,i.selected::jsonb
from (values
  ('MA03',null,'paper_bowl',1500,'[{"id":"20000000-0000-4000-8000-000000000001","name":"Sawi"}]'),
  ('BK03','with','plastic',0,'[{"id":"20000000-0000-4000-8000-000000000002","name":"Mi kuning"}]'),
  ('MN02',null,'none',0,'[]')
) i(code,choice,packaging,fee,selected)
join private.products p on p.code = i.code cross join private.orders o;
set constraints all immediate;
set constraints all deferred;

update private.orders set phone = null;
select pg_temp.reject($q$update private.orders set customer_name = null$q$);
select pg_temp.reject($q$update private.orders set customer_name = ' '$q$);
select pg_temp.reject($q$update private.orders set address = null$q$);
select pg_temp.reject($q$update private.orders set distance_m = 'NaN'$q$);
select pg_temp.reject($q$update private.orders set distance_m = 'Infinity'$q$);
select pg_temp.reject($q$update private.orders set distance_m = -1$q$);
select pg_temp.reject($q$update private.orders set total = 56501$q$);
select pg_temp.reject($q$update private.orders set token_hash = null$q$);
select pg_temp.reject($q$update private.orders set request_hash = 'x'$q$);
select pg_temp.reject($q$update private.orders set status = 'completed', completed_at = now()$q$);
select pg_temp.reject($q$update private.orders set service = 'pickup'$q$);
select pg_temp.reject($q$update private.orders set channel = 'pos'$q$);
select pg_temp.reject($q$insert into private.orders (channel,service,status,customer_name,subtotal_produk,
  packaging_fee,delivery_fee,total,token_hash,idempotency_key,request_hash)
  select 'web','dine_in','new','Uji',1000,0,0,1000,token_hash,gen_random_uuid(),request_hash from private.orders$q$,'23505');
select pg_temp.reject($q$insert into private.orders (channel,service,status,customer_name,subtotal_produk,
  packaging_fee,delivery_fee,total,token_hash,idempotency_key,request_hash)
  select 'web','dine_in','new','Uji',1000,0,0,1000,sha256('lain'),idempotency_key,request_hash from private.orders$q$,'23505');
select pg_temp.reject($q$delete from private.payments$q$);
select pg_temp.reject($q$insert into private.payments select * from private.payments$q$,'23505');
select pg_temp.reject($q$update private.payments set amount = 1$q$);
select pg_temp.reject($q$update private.payments set status = 'paid', verified_at = now(), cash_received = 56000$q$);
select pg_temp.reject($q$update private.order_items set qty = 2$q$);
select pg_temp.reject($q$delete from private.order_events$q$);
select pg_temp.reject($q$update private.order_events set new_value = 'ready'$q$);
select pg_temp.reject($q$insert into private.order_events (order_id,actor,event_type,new_value)
  select id,'system','order_status','cancelled' from private.orders$q$);
select pg_temp.reject($q$delete from private.products where code = 'MN02'$q$,'23503');

-- POS anonim, pengarsipan dan perubahan katalog.
insert into private.orders (id,channel,service,status,completed_at,subtotal_produk,packaging_fee,
  delivery_fee,total,idempotency_key,request_hash)
values ('40000000-0000-4000-8000-000000000002','pos','dine_in','completed',now(),16000,0,0,16000,
  gen_random_uuid(),sha256('pos'));
insert into private.order_events (order_id,actor,admin_id,event_type,new_value)
  select id,'admin','30000000-0000-4000-8000-000000000001','order_status','completed'
  from private.orders where channel = 'pos';
insert into private.payments (order_id,method,status,amount,cash_received,verified_at)
  select id,'cash','paid',total,20000,now() from private.orders where channel = 'pos';

create function pg_temp.add_bakso(choice text, isian jsonb) returns void language sql as $$
  insert into private.order_items (order_id,product_id,product_name,kind,unit_price,qty,
    noodle_choice,packaging,packaging_unit_fee,selected_options)
  select o.id,p.id,p.name,p.kind,p.price,1,choice,'none',0,isian
  from private.orders o cross join private.products p where channel = 'pos' and code = 'BK02'
$$;
select pg_temp.reject($q$select pg_temp.add_bakso(null,'[]')$q$);
select pg_temp.reject($q$select pg_temp.add_bakso('with','[]')$q$);
select pg_temp.reject($q$select pg_temp.add_bakso('without','[{"id":"20000000-0000-4000-8000-000000000002","name":"Mi kuning"}]')$q$);
select pg_temp.reject($q$select pg_temp.add_bakso('with','[{}]')$q$);
select pg_temp.add_bakso('without','[]');
set constraints all immediate;
update private.products set name = 'Contoh', price = 20000, archived_at = now(), available = false where code = 'BK02';
do $$
begin
  assert exists (select from private.order_items where product_name = 'Bakso Urat' and unit_price = 16000);
  assert (select count(distinct order_no) = 2 from private.orders);
end
$$;
