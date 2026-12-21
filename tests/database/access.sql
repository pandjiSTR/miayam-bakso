\echo Hak akses, RLS, publikasi dan kebijakan objek
do $$
begin
  assert (select count(*) = 15 and bool_and(rowsecurity) from pg_tables where schemaname = 'private');
  assert (select count(*) = 5 from pg_indexes where schemaname = 'private'
    and indexname in ('orders_queue','orders_completed','order_items_order_product',
      'order_events_history','products_category_available'));
  assert not has_schema_privilege('anon','private','USAGE');
  assert not has_schema_privilege('authenticated','api','USAGE');
  assert has_schema_privilege('service_role','api','USAGE');
  assert not exists (
    select from pg_class c cross join (values ('anon'),('authenticated'),('service_role')) r(role_name)
    where c.relnamespace = 'private'::regnamespace and c.relkind = 'r'
    and (has_table_privilege(r.role_name::name,c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      or has_table_privilege(r.role_name::name,c.oid,'SELECT')
        and not (r.role_name = 'authenticated' and c.relname = 'order_events'))
  );
  assert not exists (
    select from pg_proc p where p.pronamespace = 'private'::regnamespace and
      (has_function_privilege('anon',p.oid,'EXECUTE') or
        (has_function_privilege('authenticated',p.oid,'EXECUTE') and p.proname <> 'is_active_admin'))
  );
  assert (select pubinsert and not pubupdate and not pubdelete and not pubtruncate
    from pg_publication where pubname = 'supabase_realtime');
  assert (select count(*) = 1 and bool_and(schemaname = 'private' and tablename = 'order_events')
    from pg_publication_tables where pubname = 'supabase_realtime');
  assert (select public and file_size_limit = 5242880 from storage.buckets where id = 'product-photos');
  assert (select not public and file_size_limit = 2097152 from storage.buckets where id = 'qris-demo');
  assert (select bool_and(allowed_mime_types = array['image/jpeg','image/png','image/webp']) from storage.buckets);
end
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000001"}';
do $$
begin
  assert private.is_active_admin();
  assert (select count(*) = 2 from private.order_events);
end
$$;
select pg_temp.reject('select * from private.orders','42501');
select pg_temp.reject('delete from private.order_events','42501');
insert into storage.objects values ('product-photos','uji.webp'),('qris-demo','simulasi.png');
update storage.objects set name = 'foto.jpg' where name = 'uji.webp';
select pg_temp.reject($q$insert into storage.objects values ('product-photos','uji.html')$q$,'42501');
select pg_temp.reject($q$insert into storage.objects values ('lain','uji.jpg')$q$,'42501');

-- Akun nonadmin dan akun pemilik yang dinonaktifkan.
set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000003"}';
do $$
begin
  assert not private.is_active_admin();
  assert not exists (select from private.order_events);
  assert not exists (select from storage.objects);
end
$$;
select pg_temp.reject('select * from private.orders','42501');
select pg_temp.reject('update private.admins set active = true','42501');
select pg_temp.reject($q$insert into storage.objects values ('product-photos','lain.jpg')$q$,'42501');
delete from storage.objects;
set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000002"}';
do $$
begin
  assert not private.is_active_admin();
  assert not exists (select from private.order_events);
  assert not exists (select from storage.objects);
end
$$;
select pg_temp.reject($q$insert into storage.objects values ('qris-demo','lain.png')$q$,'42501');
reset role;

set local role anon;
set local request.jwt.claims = '{}';
select pg_temp.reject('select * from private.orders','42501');
select pg_temp.reject('select * from private.order_events','42501');
select pg_temp.reject('select private.is_active_admin()','42501');
select pg_temp.reject($q$insert into storage.objects values ('product-photos','tamu.png')$q$,'42501');
do $$ begin assert not exists (select from storage.objects); end $$;
reset role;
do $$
begin
  assert (select count(*) = 2 from storage.objects);
  assert exists (select from storage.objects where name = 'foto.jpg');
end
$$;
