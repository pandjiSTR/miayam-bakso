\echo Kemasan, alat makan, kontak opsional dan ulasan tanpa komentar
savepoint packaging;
set constraints all deferred;
update private.store_settings set mode='open';
do $$
declare
  t text := repeat('f3',32);
  a uuid := (select user_id from private.admins where active limit 1);
  p jsonb := jsonb_build_object('service','pickup','customer_name','Uji','method','cash',
    'total','26000','delivery_fee','0','idempotency_key',gen_random_uuid(),
    'items',jsonb_build_array(pg_temp.item('MA01','plastic',2)||'{"cutlery":true}'));
  sale jsonb;
  target jsonb;
begin
  assert api.create_order(p,t)->>'total'='28000';
  p := p || '{"total":"28000"}';
  sale := api.create_order(p,t);
  assert sale->>'phone' is null and sale#>>'{items,0,cutlery_unit_fee}'='1000';
  assert api.create_order(p,t)=sale;
  target := jsonb_build_object('order_id',sale->'id');
  perform api.set_order_status(target||'{"expected":"new","status":"preparing"}',a);
  perform api.set_order_status(target||'{"expected":"preparing","status":"ready"}',a);
  perform api.set_payment_status(target||'{"expected":"unpaid","status":"paid","cash_received":"28000"}',a);
  perform api.set_order_status(target||'{"expected":"ready","status":"completed"}',a);
  perform api.guest_message(jsonb_build_object('kind','review','id',gen_random_uuid(),'rating',4,'body',''),t);
  assert api.get_reviews('{}')#>>'{recent,0,rating}'='4' and api.get_reviews('{}')#>>'{distribution,3}'='1';
  assert api.get_reviews('{}')#>>'{recent,0,body}'='';
  begin
    perform api.set_order_status(target||'{"expected":"completed","status":"ready"}',a);
    assert false;
  exception when raise_exception then null; end;
  p := jsonb_set(p,'{items,0,packaging}','"none"')||jsonb_build_object('idempotency_key',gen_random_uuid(),'service','dine_in');
  begin
    perform api.create_order(p,repeat('f4',32));
    assert false;
  exception when raise_exception then null; end;
end
$$;
set constraints all immediate;
rollback to packaging;
