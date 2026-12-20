\echo F5 | Hak EXECUTE minimum, perubahan kasir, panel admin dan tarif atomik
do $$
begin
  assert (select count(*)=16 and bool_and(
    has_function_privilege('service_role',oid,'EXECUTE') and
    not has_function_privilege('anon',oid,'EXECUTE') and
    not has_function_privilege('authenticated',oid,'EXECUTE')
  ) from pg_proc where pronamespace='api'::regnamespace);
  assert not exists(select from pg_proc where pronamespace in ('private'::regnamespace,'api'::regnamespace)
    and prosecdef and not coalesce('search_path=""'=any(proconfig),false));
end
$$;
savepoint change_owner;
update private.admins set active=false;
insert into auth.users (id) values ('50000000-0000-4000-8000-000000000002');
insert into private.admins values ('50000000-0000-4000-8000-000000000002',true);
select pg_temp.reject($q$select api.create_pos_sale(p,pg_temp.owner()) from pos$q$,'42501');
select pg_temp.reject($q$select api.get_sales_summary('{}','50000000-0000-4000-8000-000000000001')$q$,'42501');
rollback to change_owner;
select pg_temp.reject($q$select api.save_catalog('{"action":"availability","price":"1"}',pg_temp.owner())$q$,'P0001');
select pg_temp.reject($q$select api.save_settings('{"action":"payment","method":"transfer","enabled":true}',pg_temp.owner())$q$);
select pg_temp.reject($q$select api.save_settings('{"action":"payment","method":"qris","enabled":true,
  "qr_path":"hilang.png"}',pg_temp.owner())$q$,'P0001');
do $$
declare
  a uuid := pg_temp.owner();
  category uuid;
  opt uuid;
  prod uuid;
  product jsonb;
begin
  category := (api.save_catalog('{"action":"category","name":"Contoh","kind":"food","sort_order":4}',a)->>'id')::uuid;
  opt := (api.save_catalog('{"action":"option","name":"Isian uji","group_name":"noodle"}',a)->>'id')::uuid;
  product := jsonb_build_object('action','product','category_id',category,'code','UJI2','name','Contoh','price','3000',
    'available',true,'noodle_choice_required',true,'options',
    jsonb_build_array(jsonb_build_object('id',opt,'default_selected',false)));
  prod := (api.save_catalog(product,a)->>'id')::uuid;
  perform api.save_catalog(product||jsonb_build_object('id',prod,'price','4000'),a);
  assert (select price=4000 from private.products where id=prod);
  perform api.save_settings('{"action":"operations","mode":"scheduled","delivery_enabled":false}',a);
  perform api.save_settings('{"action":"profile","name":"Uji","opens_at":"12:00","closes_at":"20:00"}',a);
  assert (select lat is null and lng is null from private.store_settings);
end
$$;
set constraints all deferred;
select user_id as owner_id from private.admins where active \gset
set local role service_role;
select api.save_settings('{"action":"shipping","min_food_qty":1,"paper_bowl_fee":"1000",
  "rates":[{"min_m":1000,"max_m":2500,"fee":"2000"},{"min_m":0,"max_m":1000,"fee":"1000"}]}',
  :'owner_id')->'rates';
set constraints all immediate;
reset role;
do $$ begin assert private.rate(1000)=2000 and private.rate(2500.0001) is null; end $$;
