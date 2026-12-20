\echo Percakapan, pemisahan akses dan ulasan
savepoint communication;
set constraints all deferred;
do $$
declare
  a uuid := pg_temp.owner();
  token text := repeat('cd',32);
  request jsonb := jsonb_build_object('kind','chat','id',gen_random_uuid(),'body','Tanpa kecap');
  picture jsonb := jsonb_build_object('kind','chat','id',gen_random_uuid(),'photo',
    encode(decode('ffd8ff'||repeat('01',100)||'ffd9','hex'),'base64'));
  target jsonb;
  read_photo jsonb := jsonb_build_object('kind','image','id',picture->>'id');
  review jsonb := jsonb_build_object('kind','review','id',gen_random_uuid(),'rating',5,'body','Enak');
begin
  perform api.create_order((select p from cart)||jsonb_build_object('idempotency_key',gen_random_uuid()),token);
  target := jsonb_build_object('order_id',private.guest_id(token));
  begin
    perform api.guest_message(review,token);
    assert false;
  exception when raise_exception then null; end;
  perform api.guest_message(request,token);
  perform api.guest_message(request,token);
  assert api.list_orders('{}',a)#>>'{0,awaiting_reply}'='true';
  perform api.admin_message(target||picture,a);
  assert api.list_orders('{}',a)#>>'{0,awaiting_reply}'='false';
  assert jsonb_array_length(api.get_guest_order('{}',token)->'messages')=2;
  assert api.get_admin_order(target,a)#>>'{messages,0,body}'='Tanpa kecap';
  assert api.get_guest_order('{}',token)#>>'{messages,1,sender}'='admin';
  assert api.get_guest_order('{}',token)#>'{messages,1,photo}' is null;
  assert api.guest_message(read_photo,token) ? 'photo';
  begin
    perform api.guest_message(read_photo,repeat('ab',32));
    assert false;
  exception when raise_exception then null; end;
  begin
    perform api.admin_message(target||read_photo,gen_random_uuid());
    assert false;
  exception when insufficient_privilege then null; end;
  assert not exists(select from private.order_events where new_value like '%kecap%');
  perform api.guest_message(review,repeat('ab',32));
  assert api.get_reviews('{}')='{"count":1,"average":5,"recent":[{"rating":5,"body":"Enak"}]}'::jsonb;
  begin
    perform api.guest_message(review||jsonb_build_object('id',gen_random_uuid()),repeat('ab',32));
    assert false;
  exception when raise_exception then null; end;
end
$$;
set constraints all immediate;
rollback to communication;
